import { createFile, createFolder } from '@domain/Entities/FileSystem';
import type { FSNode } from '@domain/Entities/FileSystem';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import type { IFileSystem, FsManifest } from '@/Shared/Interfaces/IFileSystem';
import { getMimeTypeFromExtension } from '@/Shared/Utils/getMimeTypeFromExtension';
import { hashBlob } from '@/Shared/Utils/hashBlob';
import type { CreateFolderOptions } from '@/Shared/Interfaces/CreateFolderOptions';
import { generateUUID } from '@/Shared/Utils/uuid';

const API_BASE = '/api/fs';
const FETCH_TIMEOUT = 60000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = FETCH_TIMEOUT,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

interface FSFileEntry {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modifiedAt?: string;
  createdAt?: string;
}

interface FSFileContent {
  path: string;
  content: string;
  encoding: 'utf-8' | 'base64';
}

let apiBaseUrl = API_BASE;

export function setApiBaseUrl(url: string): void {
  apiBaseUrl = url;
}

export class DockerFileSystemAdapter implements IFileSystem {
  private nodes: Map<string, FSNode> = new Map();
  private pathToId: Map<string, string> = new Map();
  private ready = false;
  private rootFolderId: string;
  private initPromise: Promise<void> | null = null;

  constructor() {
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  async initialize(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.doInitialize();
    return this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    try {
      const response = await fetch(`${apiBaseUrl}?action=readdir&path=/`);
      if (response.ok) {
        const entries: FSFileEntry[] = await response.json();
        await this.syncFromEntries(entries, null);
      }
    } catch (error) {
      console.warn('[DockerFS] Failed to initialize from server:', error);
    }
    this.ready = true;
  }

  async reinitialize(): Promise<void> {
    this.ready = false;
    this.nodes.clear();
    this.pathToId.clear();
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
    this.initPromise = null;
    await this.initialize();
  }

  isReady(): boolean {
    return this.ready;
  }

  isEmpty(): boolean {
    return this.nodes.size === 0;
  }

  // ── Node read operations (sync) ────────────────────────────────────────────

  getNode(id: string): FSNode | undefined {
    return this.nodes.get(id);
  }

  getChildren(folderId: string): FSNode[] {
    const children: FSNode[] = [];
    for (const node of this.nodes.values()) {
      if (node.parentId === folderId) {
        children.push(node);
      }
    }
    return children;
  }

  getRootNodes(): FSNode[] {
    return Array.from(this.nodes.values()).filter(n => n.parentId === null);
  }

  getAllNodes(): FSNode[] {
    return Array.from(this.nodes.values());
  }

  // ── Node write operations (async, server-first for move/delete) ────────────

  async createFile(
    name: string,
    content: string,
    parentId: string | null,
    url?: string,
  ): Promise<FileNode> {
    const id = generateUUID();
    const parentPath = parentId ? this.getPathFromId(parentId) : '/';
    const filePath = parentPath ? `${parentPath}/${name}`.replace('//', '/') : `/${name}`;
    const fileUrl = url ?? `/api/fs?action=file&path=${encodeURIComponent(filePath)}`;

    const file = createFile(name, content, parentId, this.getMimeType(name), fileUrl);
    const fileWithId: FileNode = { ...file, id };

    this.nodes.set(id, fileWithId);
    this.pathToId.set(filePath, id);

    this.writeFileToServer(filePath, content).catch(error => {
      console.warn(`[DockerFS] Failed to create file on server:`, error);
    });

    return fileWithId;
  }

  async createFolder(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): Promise<FolderNode> {
    const id = generateUUID();
    const parentPath = parentId ? this.getPathFromId(parentId) : '/';

    const options: CreateFolderOptions = {};
    if (iconName) options.iconName = iconName;
    if (iconColor) options.iconColor = iconColor;

    const folder = createFolder(name, parentId, options);
    const folderWithId: FolderNode = { ...folder, id };

    this.nodes.set(id, folderWithId);
    if (parentPath) {
      this.pathToId.set(`${parentPath}/${name}`.replace('//', '/'), id);
    }

    this.createDirOnServer(parentPath ? `${parentPath}/${name}` : `/${name}`).catch(error => {
      console.warn(`[DockerFS] Failed to create folder on server:`, error);
    });

    return folderWithId;
  }

  async updateFile(id: string, content: string): Promise<FileNode> {
    const node = this.nodes.get(id);
    if (!node || node.type !== 'file') {
      throw new Error(`File not found: ${id}`);
    }

    const file = node as FileNode;
    const path = this.getPathFromId(id);

    const updatedFile: FileNode = { ...file, content, updatedAt: new Date() };
    this.nodes.set(id, updatedFile);

    if (path) {
      this.writeFileToServer(path, content).catch(error => {
        console.warn(`[DockerFS] Failed to update file on server:`, error);
      });
    }

    return updatedFile;
  }

  async move(id: string, newParentId: string | null): Promise<FSNode> {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`Node not found: ${id}`);

    if (newParentId === id) throw new Error('Cannot move a folder into itself');

    if (newParentId !== null) {
      let cur: string | null = newParentId;
      while (cur !== null) {
        if (cur === id) throw new Error('Cannot move a folder into one of its descendants');
        cur = this.nodes.get(cur)?.parentId ?? null;
      }
    }

    const oldPath = this.getPathFromId(id);
    const newParentPath = newParentId ? this.getPathFromId(newParentId) : '/';
    const newPath = newParentPath
      ? `${newParentPath}/${node.name}`.replace('//', '/')
      : `/${node.name}`;

    if (!oldPath) throw new Error(`Cannot determine path for node ${id}`);
    if (!newParentPath && newParentId !== null)
      throw new Error(`Cannot determine parent path for ${newParentId}`);

    const response = await fetchWithTimeout(
      `${apiBaseUrl}?action=move&oldPath=${encodeURIComponent(oldPath)}&newPath=${encodeURIComponent(newPath)}`,
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error((errorData as { error?: string }).error || `HTTP ${response.status}`);
    }

    const movedNode: FSNode = { ...node, parentId: newParentId };
    this.nodes.set(id, movedNode);
    this.pathToId.delete(oldPath);
    this.pathToId.set(newPath, id);

    return movedNode;
  }

  async delete(id: string): Promise<void> {
    const path = this.getPathFromId(id);
    this.deleteRecursive(id);

    if (path) {
      try {
        await this.deleteFromServer(path);
      } catch (error) {
        console.warn(`[DockerFS] Failed to delete ${path} on server:`, error);
        throw error;
      }
    }
  }

  // ── Path-based file I/O ────────────────────────────────────────────────────

  async readFile(path: string): Promise<string> {
    try {
      const response = await fetch(`${apiBaseUrl}?action=read&path=${encodeURIComponent(path)}`);
      if (response.ok) {
        const data: FSFileContent = await response.json();
        return data.content;
      }
    } catch (error) {
      console.warn(`[DockerFS] Failed to read file ${path}:`, error);
    }
    return '';
  }

  async writeFile(path: string, content: string): Promise<void> {
    await this.writeFileToServer(path, content);
  }

  // ── Blob operations ────────────────────────────────────────────────────────

  async saveBlob(blob: Blob): Promise<string> {
    const hash = await hashBlob(blob);
    const ext = blob.type.split('/')[1] || 'bin';
    const path = `/.blobs/${hash}.${ext}`;

    try {
      await fetch(`${apiBaseUrl}?action=writeBinary&path=${encodeURIComponent(path)}`, {
        method: 'POST',
        body: blob,
      });
    } catch (error) {
      console.warn(`[DockerFS] Failed to save blob ${path}:`, error);
    }

    return `/api/fs?action=file&path=${encodeURIComponent(path)}`;
  }

  async getBlob(url: string): Promise<Blob | null> {
    if (!url.startsWith('/api/fs')) return null;

    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      return await response.blob();
    } catch {
      return null;
    }
  }

  async toBlobUrl(url: string): Promise<string | null> {
    if (!url.startsWith('/api/fs')) return null;

    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const blob = await response.blob();
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  }

  // ── Manifest / SHA ─────────────────────────────────────────────────────────

  async getManifestSha(): Promise<string | null> {
    return null;
  }

  async saveManifestSha(_sha: string): Promise<void> {
    // No-op for Docker filesystem
  }

  seed(_manifest: FsManifest): Promise<void> {
    return Promise.resolve();
  }

  mergeSeed(_manifest: FsManifest): Promise<void> {
    return Promise.resolve();
  }

  // ── Clear ──────────────────────────────────────────────────────────────────

  async clearAll(): Promise<void> {
    this.nodes.clear();
    this.pathToId.clear();
    this.ready = false;
    this.initPromise = null;
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private getMimeType(filename: string): string {
    return getMimeTypeFromExtension(filename) || 'application/octet-stream';
  }

  private getPathFromId(id: string | null): string | null {
    if (!id) return null;

    for (const [path, nodeId] of this.pathToId.entries()) {
      if (nodeId === id) return path;
    }

    const node = this.nodes.get(id);
    if (!node) return null;
    if (!node.parentId) return `/${node.name}`;

    const parentPath = this.getPathFromId(node.parentId);
    return parentPath ? `${parentPath}/${node.name}` : null;
  }

  private deleteRecursive(id: string): void {
    for (const child of this.getChildren(id)) {
      this.deleteRecursive(child.id);
    }
    this.nodes.delete(id);
    for (const [path, nodeId] of this.pathToId.entries()) {
      if (nodeId === id) this.pathToId.delete(path);
    }
  }

  private async syncFromEntries(entries: FSFileEntry[], parentId: string | null): Promise<void> {
    for (const entry of entries) {
      const id = generateUUID();

      if (entry.type === 'directory') {
        const folder = createFolder(entry.name, parentId);
        this.nodes.set(id, { ...folder, id });
        this.pathToId.set(entry.path, id);

        const children = await this.fetchReaddir(entry.path);
        await this.syncFromEntries(children, id);
      } else {
        const url = `/api/fs?action=file&path=${encodeURIComponent(entry.path)}`;
        const file = createFile(entry.name, '', parentId, this.getMimeType(entry.name), url);
        this.nodes.set(id, { ...file, id });
        this.pathToId.set(entry.path, id);
      }
    }
  }

  private async fetchReaddir(path: string): Promise<FSFileEntry[]> {
    try {
      const response = await fetch(
        `${apiBaseUrl}?action=readdir&path=${encodeURIComponent(path)}`,
      );
      if (response.ok) return await response.json();
    } catch (error) {
      console.warn(`[DockerFS] Failed to readdir ${path}:`, error);
    }
    return [];
  }

  private async writeFileToServer(path: string, content: string): Promise<void> {
    try {
      await fetch(`${apiBaseUrl}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, content }),
      });
    } catch (error) {
      console.warn(`[DockerFS] Failed to write file ${path}:`, error);
    }
  }

  private async createDirOnServer(path: string): Promise<void> {
    try {
      await fetch(`${apiBaseUrl}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
    } catch (error) {
      console.warn(`[DockerFS] Failed to create directory ${path}:`, error);
    }
  }

  private async deleteFromServer(path: string): Promise<void> {
    try {
      await fetch(`${apiBaseUrl}?path=${encodeURIComponent(path)}`, { method: 'DELETE' });
    } catch (error) {
      console.warn(`[DockerFS] Failed to delete ${path}:`, error);
    }
  }
}
