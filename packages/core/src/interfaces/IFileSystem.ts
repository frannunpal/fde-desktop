import type { FSNode } from '../types/FileSystemTypes';
import type { FileNode } from './FileNode';
import type { FolderNode } from './FolderNode';

export interface FsManifestFile {
  name: string;
  folder: string;
  mimeType: string;
  url: string;
}

export interface FsManifest {
  folders: string[];
  files: FsManifestFile[];
}

export interface IFileSystem {
  // Lifecycle
  initialize(userId?: string): Promise<void>;
  reinitialize(userId?: string): Promise<void>;
  isReady(): boolean;
  isEmpty(): boolean;

  // Read (sync — in-memory cache)
  getNode(id: string): FSNode | undefined;
  getChildren(folderId: string): FSNode[];
  getChildrenByPath(folderPath: string): FSNode[];
  getNodePath(nodeId: string): string | null;
  getRootNodes(): FSNode[];
  getAllNodes(): FSNode[];

  // Write (async — persisted before cache update)
  createFile(
    name: string,
    content: string,
    parentId: string | null,
    url?: string,
  ): Promise<FileNode>;
  createFolder(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): Promise<FolderNode>;
  updateFile(id: string, content: string): Promise<FileNode>;
  move(id: string, newParentId: string | null): Promise<FSNode>;
  delete(id: string): Promise<void>;

  // File content (path-based — Docker only; IndexedDB no-ops)
  readFile(path: string): Promise<string>;
  writeFile(path: string, content: string): Promise<void>;

  // Blobs
  saveBlob(blob: Blob): Promise<string>;
  /** url: `idb://{hash}` for IndexedDB, `/api/fs?action=file&path=...` for Docker */
  getBlob(url: string): Promise<Blob | null>;
  toBlobUrl(url: string): Promise<string | null>;

  // Seeding
  seed(manifest: FsManifest): Promise<void>;
  mergeSeed(manifest: FsManifest): Promise<void>;
  getManifestSha(): Promise<string | null>;
  saveManifestSha(sha: string): Promise<void>;

  // Reset
  clearAll(): Promise<void>;
}
