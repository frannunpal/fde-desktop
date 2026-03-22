import type { FSNode } from '@/Shared/Types/FileSystemTypes';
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
  getNode(id: string): FSNode | undefined;
  getChildren(folderId: string): FSNode[];
  createFile(name: string, content: string, parentId: string | null, url?: string): FileNode;
  createFolder(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): FolderNode;
  updateFile(id: string, content: string): FileNode;
  move(id: string, newParentId: string | null): FSNode;
  delete(id: string): void;
  getRootNodes(): FSNode[];
  getAllNodes(): FSNode[];
  initialize?(): Promise<void>;
  isReady?(): boolean;
  clear?(): void;
  clearAll?(): Promise<void>;
  getManifestSha(): Promise<string | null>;
  saveManifestSha(sha: string): Promise<void>;
  isEmpty?(): boolean;
  seed(manifest: FsManifest): Promise<void>;
  mergeSeed(manifest: FsManifest): Promise<void>;
}
