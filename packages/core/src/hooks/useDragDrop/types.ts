export type DragItemType = 'app' | 'file' | 'folder';

export type DropTargetType =
  | 'launcher-folder'
  | 'filesystem-folder'
  | 'desktop'
  | 'available-apps'
  | 'window';

export interface DragItemData {
  type: DragItemType;
  id: string;
  name: string;
  sourceId: string;
  sourceType: DropTargetType;
  metadata?: {
    fcIcon?: string;
    iconUrl?: string;
    icon?: string;
    iconColor?: string;
    mimeType?: string;
  };
}

export interface DropTarget {
  type: DropTargetType;
  id: string;
  name: string;
  accepts: DragItemType[];
  metadata?: {
    appId?: string;
    currentFolderId?: string | null;
    dropPosition?: { x: number; y: number };
    isCompatible?: boolean;
  };
}

export interface DragDropContextValue {
  activeItem: DragItemData | null;
  overTarget: DropTarget | null;
}
