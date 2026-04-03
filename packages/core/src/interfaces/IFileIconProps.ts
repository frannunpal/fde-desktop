import type { FolderNode } from './FolderNode';
import type { FileNode } from './FileNode';

export interface FileIconProps {
  type: 'file' | 'folder';
  name?: string;
  folderNode?: FolderNode;
  fileNode?: FileNode;
  size?: number;
  iconName?: string;
}
