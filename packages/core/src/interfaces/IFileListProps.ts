import type { FSNode } from '../types/FileSystemTypes';
import type { FileNode } from './FileNode';

export interface FileListProps {
  nodes: FSNode[];
  onNavigate: (id: string) => void;
  onOpenFile: (node: FileNode) => void;
  onNodeContextMenu: (e: React.MouseEvent, nodeId: string) => void;
  currentFolderId?: string | null;
  lastCreatedNodeId?: string | null;
}

export interface FileListItemProps {
  node: FSNode;
  onNavigate: (id: string) => void;
  onOpenFile: (node: FileNode) => void;
  onContextMenu: (e: React.MouseEvent, nodeId: string) => void;
  currentFolderId?: string | null;
  isNewlyCreated?: boolean;
}
