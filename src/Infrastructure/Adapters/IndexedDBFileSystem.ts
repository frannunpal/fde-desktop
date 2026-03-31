import { createFile, createFolder } from '@domain/Entities/FileSystem';
import type { FSNode } from '@domain/Entities/FileSystem';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import type { IFileSystem, FsManifest } from '@/Shared/Interfaces/IFileSystem';
import { getMimeTypeFromExtension } from '@/Shared/Utils/getMimeTypeFromExtension';
import { hashBlob } from '@/Shared/Utils/hashBlob';

const DB_NAME = 'fran-desktop-fs';
const NODES_STORE = 'nodes';
const BLOBS_STORE = 'blobs';
const METADATA_STORE = 'metadata';
const DB_VERSION = 2;

type PersistQueueItem =
  | { type: 'set'; key: string; value: FSNode }
  | { type: 'delete'; key: string };

export class IndexedDBFileSystem implements IFileSystem {
  private db: IDBDatabase | null = null;
  private nodes: Map<string, FSNode> = new Map();
  private ready = false;
  private initPromise: Promise<void> | null = null;
  private persistQueue: PersistQueueItem[] = [];
  private persistScheduled = false;

  async initialize(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.doInitialize();
    return this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    await this.openDatabase();
    await this.loadNodes();
    await this.migrateFromLocalStorage();
    this.ready = true;
  }

  private openDatabase(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(NODES_STORE)) {
          db.createObjectStore(NODES_STORE);
        }
        if (!db.objectStoreNames.contains(BLOBS_STORE)) {
          db.createObjectStore(BLOBS_STORE);
        }
        if (!db.objectStoreNames.contains(METADATA_STORE)) {
          db.createObjectStore(METADATA_STORE);
        }
      };
    });
  }

  private async loadNodes(): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(NODES_STORE, 'readonly');
      const store = tx.objectStore(NODES_STORE);
      const request = store.getAll();

      request.onsuccess = () => {
        const keys = tx.objectStore(NODES_STORE).getAllKeys();
        keys.onsuccess = () => {
          const nodeEntries = request.result as FSNode[];
          const keyEntries = keys.result as IDBValidKey[];
          for (let i = 0; i < nodeEntries.length; i++) {
            const key = String(keyEntries[i]);
            this.nodes.set(key, nodeEntries[i]);
          }
          resolve();
        };
        keys.onerror = () => reject(keys.error);
      };
      request.onerror = () => reject(request.error);
    });
  }

  private async migrateFromLocalStorage(): Promise<void> {
    const legacyKey = 'fran-desktop:filesystem';
    const legacyData = localStorage.getItem(legacyKey);

    if (!legacyData) return;

    if (this.nodes.size === 0) {
      try {
        const entries = JSON.parse(legacyData) as [string, FSNode][];
        for (const [id, node] of entries) {
          this.nodes.set(id, node);
        }
        await this.persistAllNodes();
        localStorage.removeItem(legacyKey);
      } catch {
        // Migration failed, continue fresh
      }
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  async reinitialize(): Promise<void> {
    // IndexedDB data persists in the database — just ensure initialized
    if (!this.ready) {
      await this.initialize();
    }
  }

  private persistAllNodes(): Promise<void> {
    if (!this.db) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(NODES_STORE, 'readwrite');
      const store = tx.objectStore(NODES_STORE);

      for (const [id, node] of this.nodes.entries()) {
        store.put(node, id);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private schedulePersist(): void {
    if (this.persistScheduled) return;
    this.persistScheduled = true;

    queueMicrotask(() => {
      this.persistScheduled = false;
      this.flushPersistQueue();
    });
  }

  private flushPersistQueue(): void {
    if (!this.db || this.persistQueue.length === 0) return;

    const items = [...this.persistQueue];
    this.persistQueue = [];

    const tx = this.db.transaction(NODES_STORE, 'readwrite');
    const store = tx.objectStore(NODES_STORE);

    tx.onerror = () => {
      console.error('IndexedDB write failed', tx.error);
    };

    for (const item of items) {
      if (item.type === 'set') {
        store.put(item.value, item.key);
      } else if (item.type === 'delete') {
        store.delete(item.key);
      }
    }
  }

  private persistNode(id: string, node: FSNode): void {
    this.persistQueue.push({ type: 'set', key: id, value: node });
    this.schedulePersist();
  }

  private deleteNodeFromPersist(id: string): void {
    this.persistQueue.push({ type: 'delete', key: id });
    this.schedulePersist();
  }

  // ── Blob operations ────────────────────────────────────────────────────────

  async saveBlob(blob: Blob): Promise<string> {
    if (!this.db) await this.initialize();

    const hash = await hashBlob(blob);

    const existing = await this.getBlob(`idb://${hash}`);
    if (existing) return `idb://${hash}`;

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(BLOBS_STORE, 'readwrite');
      const store = tx.objectStore(BLOBS_STORE);
      const request = store.put(blob, hash);

      request.onsuccess = () => resolve(`idb://${hash}`);
      request.onerror = () => reject(request.error);
    });
  }

  /** Accepts the full URL returned by saveBlob (e.g. `idb://{hash}`) */
  async getBlob(url: string): Promise<Blob | null> {
    if (!this.db) await this.initialize();

    const hash = url.startsWith('idb://') ? url.slice('idb://'.length) : url;

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(BLOBS_STORE, 'readonly');
      const store = tx.objectStore(BLOBS_STORE);
      const request = store.get(hash);

      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  }

  async toBlobUrl(url: string): Promise<string | null> {
    if (!url.startsWith('idb://')) return null;
    const blob = await this.getBlob(url);
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }

  async clearBlobs(): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(BLOBS_STORE, 'readwrite');
      const store = tx.objectStore(BLOBS_STORE);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ── File content (path-based) ──────────────────────────────────────────────

  async readFile(_path: string): Promise<string> {
    // IndexedDB stores file content inside FSNode.content — no path-based access
    // Callers should use getNode(id).content directly
    return '';
  }

  async writeFile(_path: string, _content: string): Promise<void> {
    // IndexedDB uses node IDs, not paths — use updateFile(id, content) instead
  }

  // ── IFileSystem — read ops (sync) ──────────────────────────────────────────

  getNode(id: string): FSNode | undefined {
    return this.nodes.get(id);
  }

  getChildren(folderId: string): FSNode[] {
    const folder = this.nodes.get(folderId);
    if (!folder || folder.type !== 'folder') return [];
    return folder.children
      .map(childId => this.nodes.get(childId))
      .filter((n): n is FSNode => n !== undefined);
  }

  getRootNodes(): FSNode[] {
    return Array.from(this.nodes.values()).filter(n => n.parentId === null);
  }

  getAllNodes(): FSNode[] {
    return Array.from(this.nodes.values());
  }

  isEmpty(): boolean {
    return this.nodes.size === 0;
  }

  // ── IFileSystem — write ops (async) ───────────────────────────────────────

  async createFile(
    name: string,
    content: string,
    parentId: string | null,
    url?: string,
  ): Promise<FileNode> {
    const mimeType = getMimeTypeFromExtension(name);
    const file = createFile(name, content, parentId, mimeType, url);
    this.nodes.set(file.id, file);
    if (parentId) this.addChildToFolder(parentId, file.id);
    this.persistNode(file.id, file);
    return file;
  }

  async createFolder(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): Promise<FolderNode> {
    const folder = createFolder(name, parentId, { iconName, iconColor });
    this.nodes.set(folder.id, folder);
    if (parentId) this.addChildToFolder(parentId, folder.id);
    this.persistNode(folder.id, folder);
    return folder;
  }

  async updateFile(id: string, content: string): Promise<FileNode> {
    const node = this.nodes.get(id);
    if (!node || node.type !== 'file') throw new Error(`File not found: ${id}`);

    const updated: FileNode = { ...node, content, updatedAt: new Date() };
    this.nodes.set(id, updated);
    this.persistNode(id, updated);
    return updated;
  }

  async move(id: string, newParentId: string | null): Promise<FSNode> {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`Node not found: ${id}`);

    if (newParentId === id) throw new Error('Cannot move a folder into itself');

    if (newParentId !== null) {
      let currentParentId: string | null = newParentId;
      while (currentParentId !== null) {
        if (currentParentId === id)
          throw new Error('Cannot move a folder into one of its descendants');
        const parentNode = this.nodes.get(currentParentId);
        currentParentId = parentNode?.parentId ?? null;
      }
    }

    if (node.parentId) this.removeChildFromParent(node);

    const updated = { ...node, parentId: newParentId } as FSNode;
    this.nodes.set(id, updated);

    if (newParentId) this.addChildToFolder(newParentId, id);

    this.persistNode(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const node = this.nodes.get(id);
    if (!node) return;

    if (node.type === 'folder') this.deleteRecursive(node);

    this.removeChildFromParent(node);
    this.nodes.delete(id);
    this.deleteNodeFromPersist(id);
  }

  // ── Seeding ────────────────────────────────────────────────────────────────

  async getManifestSha(): Promise<string | null> {
    if (!this.db) await this.initialize();
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(METADATA_STORE, 'readonly');
      const store = tx.objectStore(METADATA_STORE);
      const request = store.get('manifestSha');
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  }

  async saveManifestSha(sha: string): Promise<void> {
    if (!this.db) await this.initialize();
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(METADATA_STORE, 'readwrite');
      const store = tx.objectStore(METADATA_STORE);
      const request = store.put(sha, 'manifestSha');
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearAll(): Promise<void> {
    this.nodes.clear();
    this.ready = false;
    this.initPromise = null;
    if (this.db) {
      await Promise.all([
        new Promise<void>((resolve, reject) => {
          const tx = this.db!.transaction(NODES_STORE, 'readwrite');
          tx.objectStore(NODES_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        }),
        new Promise<void>((resolve, reject) => {
          const tx = this.db!.transaction(BLOBS_STORE, 'readwrite');
          tx.objectStore(BLOBS_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        }),
        new Promise<void>((resolve, reject) => {
          const tx = this.db!.transaction(METADATA_STORE, 'readwrite');
          tx.objectStore(METADATA_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        }),
      ]);
      this.db.close();
      this.db = null;
    }
  }

  async seed(manifest: FsManifest): Promise<void> {
    const folderMap = this.buildFolderMapFromManifest(manifest);

    for (const f of manifest.files) {
      const parent = folderMap.get(f.folder);
      const file = createFile(f.name, '', parent?.id ?? null, f.mimeType, f.url);
      this.nodes.set(file.id, file);
      if (parent) {
        const updated: FolderNode = { ...parent, children: [...parent.children, file.id] };
        this.nodes.set(parent.id, updated);
        folderMap.set(f.folder, updated);
      }
    }

    await this.persistAllNodes();
  }

  async mergeSeed(manifest: FsManifest): Promise<void> {
    const folderMap = this.buildFolderMapFromManifest(manifest, true);

    for (const f of manifest.files) {
      const parent = folderMap.get(f.folder);
      if (!parent) continue;

      const existingNode = this.getChildren(parent.id).find(
        n => n.type === 'file' && n.name === f.name,
      ) as FileNode | undefined;

      if (existingNode) {
        // Update url if it changed or was missing (fixes stale IDB data from old seeds)
        if (existingNode.url !== f.url) {
          const updated: FileNode = { ...existingNode, url: f.url };
          this.nodes.set(existingNode.id, updated);
        }
        continue;
      }

      const file = createFile(f.name, '', parent.id, f.mimeType, f.url);
      this.nodes.set(file.id, file);
      const updatedParent: FolderNode = { ...parent, children: [...parent.children, file.id] };
      this.nodes.set(parent.id, updatedParent);
      folderMap.set(f.folder, updatedParent);
    }

    await this.persistAllNodes();
  }

  /**
   * Builds a folderPath → FolderNode map from a manifest, creating all intermediate
   * subfolders (e.g. "Documents/docker") as children of their parent folders.
   * @param mergeMode - when true, reuse existing nodes from this.nodes instead of creating new ones
   */
  private buildFolderMapFromManifest(
    manifest: FsManifest,
    mergeMode = false,
  ): Map<string, FolderNode> {
    const folderMap = new Map<string, FolderNode>();

    // Collect all folder paths: explicit ones + any subfolder paths referenced by files
    const allPaths = new Set<string>([...manifest.folders, ...manifest.files.map(f => f.folder)]);

    // Sort so parent paths are always processed before children
    const sortedPaths = [...allPaths].sort((a, b) => a.split('/').length - b.split('/').length);

    for (const path of sortedPaths) {
      const parts = path.split('/');
      const name = parts[parts.length - 1];
      const parentPath = parts.length > 1 ? parts.slice(0, -1).join('/') : null;
      const parentFolder = parentPath ? folderMap.get(parentPath) : null;
      const parentId = parentFolder?.id ?? null;

      if (mergeMode) {
        // Reuse existing node if present
        const searchIn = parentId ? this.getChildren(parentId) : this.getRootNodes();
        const existing = searchIn.find(n => n.type === 'folder' && n.name === name) as
          | FolderNode
          | undefined;

        if (existing) {
          folderMap.set(path, existing);
          continue;
        }
      }

      const folder = createFolder(name, parentId);
      this.nodes.set(folder.id, folder);
      folderMap.set(path, folder);

      // Link new subfolder into its parent's children list
      if (parentFolder) {
        const updatedParent: FolderNode = {
          ...parentFolder,
          children: [...parentFolder.children, folder.id],
        };
        this.nodes.set(parentFolder.id, updatedParent);
        folderMap.set(parentPath!, updatedParent);
      }
    }

    return folderMap;
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private addChildToFolder(folderId: string, childId: string): void {
    const folder = this.nodes.get(folderId);
    if (!folder || folder.type !== 'folder') return;

    const updated: FolderNode = { ...folder, children: [...folder.children, childId] };
    this.nodes.set(folderId, updated);
    this.persistNode(folderId, updated);
  }

  private removeChildFromParent(node: FSNode): void {
    if (!node.parentId) return;

    const parent = this.nodes.get(node.parentId);
    if (!parent || parent.type !== 'folder') return;

    const updated: FolderNode = {
      ...parent,
      children: parent.children.filter(id => id !== node.id),
    };
    this.nodes.set(node.parentId, updated);
    this.persistNode(node.parentId, updated);
  }

  private deleteRecursive(folder: FolderNode): void {
    for (const childId of folder.children) {
      const child = this.nodes.get(childId);
      if (!child) continue;
      if (child.type === 'folder') this.deleteRecursive(child);
      this.nodes.delete(childId);
      this.deleteNodeFromPersist(childId);
    }
  }
}
