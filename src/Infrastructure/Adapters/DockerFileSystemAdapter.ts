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
      const response = await fetch(`${apiBaseUrl}?action=readdir&path=${encodeURIComponent(path)}`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.warn(`[DockerFS] Failed to readdir ${path}:`, error);
    }
    return [];
  }

  private getMimeType(filename: string): string {
    return getMimeTypeFromExtension(filename) || 'application/octet-stream';
  }

  isReady(): boolean {
    return this.ready;
  }

  /**
   * Force re-initialization of the filesystem from the server.
   * Called when the page reloads to ensure we have fresh data.
   */
  async reinitialize(): Promise<void> {
    this.ready = false;
    this.nodes.clear();
    this.pathToId.clear();
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
    this.initPromise = null;
    await this.initialize();
  }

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

  createFile(name: string, content: string, parentId: string | null, url?: string): FileNode {
    const id = generateUUID();
    const parentPath = parentId ? this.getPathFromId(parentId) : '/';
    const filePath = parentPath ? `${parentPath}/${name}`.replace('//', '/') : `/${name}`;

    // Auto-generate URL if not provided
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

  createFolder(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): FolderNode {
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

  updateFile(id: string, content: string): FileNode {
    const node = this.nodes.get(id);
    if (!node || node.type !== 'file') {
      throw new Error(`File not found: ${id}`);
    }

    const file = node as FileNode;
    const path = this.getPathFromId(id);

    const updatedFile: FileNode = {
      ...file,
      content,
      updatedAt: new Date(),
    };

    this.nodes.set(id, updatedFile);

    if (path) {
      this.writeFileToServer(path, content).catch(error => {
        console.warn(`[DockerFS] Failed to update file on server:`, error);
      });
    }

    return updatedFile;
  }

  move(id: string, newParentId: string | null): FSNode {
    const node = this.nodes.get(id);
    if (!node) {
      throw new Error(`Node not found: ${id}`);
    }

    const movedNode: FSNode = {
      ...node,
      parentId: newParentId,
    };

    this.nodes.set(id, movedNode);

    return movedNode;
  }

  async moveAsync(id: string, newParentId: string | null): Promise<FSNode> {
    const node = this.nodes.get(id);
    if (!node) {
      console.error(`[DockerFS] moveAsync - Node not found: ${id}`);
      throw new Error(`Node not found: ${id}`);
    }

    // Prevent moving a folder into itself or into its descendants
    if (newParentId === id) {
      const error = new Error('Cannot move a folder into itself');
      console.error('[DockerFS] moveAsync - Error:', error.message);
      throw error;
    }

    // Check if newParentId is a descendant of the node being moved
    if (newParentId !== null) {
      let currentParentId: string | null = newParentId;
      while (currentParentId !== null) {
        if (currentParentId === id) {
          const error = new Error('Cannot move a folder into one of its descendants');
          console.error('[DockerFS] moveAsync - Error:', error.message);
          throw error;
        }
        const parentNode = this.nodes.get(currentParentId);
        currentParentId = parentNode?.parentId ?? null;
      }
    }

    const oldPath = this.getPathFromId(id);
    const newParentPath = newParentId ? this.getPathFromId(newParentId) : '/';
    const newPath = newParentPath
      ? `${newParentPath}/${node.name}`.replace('//', '/')
      : `/${node.name}`;

    console.log('[DockerFS] moveAsync - Moving file:', {
      nodeId: id,
      nodeName: node.name,
      oldPath,
      newParentId,
      newParentPath,
      newPath,
    });

    if (!oldPath) {
      console.error(`[DockerFS] moveAsync - Cannot determine path for node ${id}`);
      throw new Error(`Cannot determine path for node ${id}`);
    }

    if (!newParentPath && newParentId !== null) {
      console.error(`[DockerFS] moveAsync - Cannot determine parent path for ${newParentId}`);
      throw new Error(`Cannot determine parent path for ${newParentId}`);
    }

    try {
      const url = `${apiBaseUrl}?action=move&oldPath=${encodeURIComponent(oldPath)}&newPath=${encodeURIComponent(newPath)}`;
      console.log('[DockerFS] moveAsync - Calling API:', url);

      const response = await fetchWithTimeout(url);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error || `HTTP ${response.status}`;
        console.error('[DockerFS] moveAsync - API error:', errorMsg);
        throw new Error(errorMsg);
      }

      console.log('[DockerFS] moveAsync - API call successful');
    } catch (error) {
      console.error('[DockerFS] moveAsync - Failed:', error);
      throw error;
    }

    const movedNode: FSNode = {
      ...node,
      parentId: newParentId,
    };

    this.nodes.set(id, movedNode);
    this.pathToId.delete(oldPath);
    this.pathToId.set(newPath, id);

    console.log('[DockerFS] moveAsync - Local state updated successfully');
    return movedNode;
  }

  async createFileAsync(
    name: string,
    content: string,
    parentId: string | null,
    url?: string,
  ): Promise<FileNode> {
    const file = this.createFile(name, content, parentId, url);
    return file;
  }

  async createFolderAsync(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): Promise<FolderNode> {
    const folder = this.createFolder(name, parentId, iconName, iconColor);
    return folder;
  }

  async deleteAsync(id: string): Promise<void> {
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

  async updateFileAsync(id: string, content: string): Promise<FileNode> {
    const file = this.updateFile(id, content);
    return file;
  }

  delete(id: string): void {
    const node = this.nodes.get(id);
    if (!node) return;

    const path = this.getPathFromId(id);

    this.deleteRecursive(id);

    if (path) {
      this.deleteFromServer(path).catch(error => {
        console.warn(`[DockerFS] Failed to delete on server:`, error);
      });
    }
  }

  private deleteRecursive(id: string): void {
    const children = this.getChildren(id);
    for (const child of children) {
      this.deleteRecursive(child.id);
    }

    this.nodes.delete(id);
    this.pathToId.forEach((nodeId, path) => {
      if (nodeId === id) {
        this.pathToId.delete(path);
      }
    });
  }

  getRootNodes(): FSNode[] {
    return Array.from(this.nodes.values()).filter(n => n.parentId === null);
  }

  getAllNodes(): FSNode[] {
    return Array.from(this.nodes.values());
  }

  private getPathFromId(id: string | null): string | null {
    if (!id) return null;

    for (const [path, nodeId] of this.pathToId.entries()) {
      if (nodeId === id) return path;
    }

    const node = this.nodes.get(id);
    if (!node) return null;

    if (!node.parentId) {
      return `/${node.name}`;
    }

    const parentPath = this.getPathFromId(node.parentId);
    return parentPath ? `${parentPath}/${node.name}` : null;
  }

  async getManifestSha(): Promise<string | null> {
    return null;
  }

  isEmpty(): boolean {
    return this.nodes.size === 0;
  }

  clear(): void {
    this.nodes.clear();
    this.pathToId.clear();
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
  }

  seed(_manifest: FsManifest): Promise<void> {
    // In Docker, filesystem is managed by the server, not seeded
    console.debug('[DockerFS] seed() not supported in Docker filesystem');
    return Promise.resolve();
  }

  mergeSeed(_manifest: FsManifest): Promise<void> {
    // In Docker, filesystem is managed by the server, not merged
    console.debug('[DockerFS] mergeSeed() not supported in Docker filesystem');
    return Promise.resolve();
  }

  async saveManifestSha(_sha: string): Promise<void> {
    // No-op for Docker filesystem
  }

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

  // Blob operations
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
    if (!url.startsWith('/api/fs') && !url.startsWith('idb://')) return null;

    if (url.startsWith('idb://')) {
      // Legacy idb:// URLs - not supported in Docker, return null
      return null;
    }

    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const blob = await response.blob();
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  }

  async clearAll(): Promise<void> {
    this.nodes.clear();
    this.pathToId.clear();
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
  }

  reset(): void {
    this.nodes.clear();
    this.pathToId.clear();
    this.ready = false;
    this.initPromise = null;
    this.rootFolderId = generateUUID();
    this.pathToId.set('/', this.rootFolderId);
  }

  // Private methods for server communication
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
      await fetch(`${apiBaseUrl}?path=${encodeURIComponent(path)}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.warn(`[DockerFS] Failed to delete ${path}:`, error);
    }
  }
}
