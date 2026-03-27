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
  getRootNodes(): FSNode[];
  getAllNodes(): FSNode[];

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

  createFileAsync?(
    name: string,
    content: string,
    parentId: string | null,
    url?: string,
  ): Promise<FileNode>;
  createFolderAsync?(
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ): Promise<FolderNode>;
  updateFileAsync?(id: string, content: string): Promise<FileNode>;
  moveAsync?(id: string, newParentId: string | null): Promise<FSNode>;
  deleteAsync?(id: string): Promise<void>;

  initialize?(): Promise<void>;
  isReady?(): boolean;
  reinitialize?(): Promise<void>;
  clear?(): void;
  clearAll?(): Promise<void>;
  getManifestSha(): Promise<string | null>;
  saveManifestSha(sha: string): Promise<void>;
  isEmpty?(): boolean;
  seed(manifest: FsManifest): Promise<void>;
  mergeSeed(manifest: FsManifest): Promise<void>;
}
