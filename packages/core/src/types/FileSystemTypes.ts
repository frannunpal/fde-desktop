import type { FileNode } from '../interfaces/FileNode';
import type { FolderNode } from '../interfaces/FolderNode';

export type FileSystemNodeType = 'file' | 'folder';

export type FSNode = FileNode | FolderNode;
