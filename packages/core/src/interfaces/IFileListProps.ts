import type { FSNode } from '../types/FileSystemTypes';
import type { FileNode } from './FileNode';

/**
 * How the FilesApp file list renders its entries.
 *
 * - `list` — compact icon layout (default, preserves legacy behaviour)
 * - `grid` — cards with an image thumbnail (or type icon) and the name below
 */
export type FileViewMode = 'list' | 'grid';

export interface FileListProps {
  nodes: FSNode[];
  onNavigate: (id: string) => void;
  onOpenFile: (node: FileNode) => void;
  onNodeContextMenu: (e: React.MouseEvent, nodeId: string) => void;
  currentFolderId?: string | null;
  lastCreatedNodeId?: string | null;
  /** Rendering mode; defaults to `list`. */
  viewMode?: FileViewMode;
}

export interface FileListItemProps {
  node: FSNode;
  onNavigate: (id: string) => void;
  onOpenFile: (node: FileNode) => void;
  onContextMenu: (e: React.MouseEvent, nodeId: string) => void;
  currentFolderId?: string | null;
  isNewlyCreated?: boolean;
  /** Rendering mode; defaults to `list`. */
  viewMode?: FileViewMode;
}
