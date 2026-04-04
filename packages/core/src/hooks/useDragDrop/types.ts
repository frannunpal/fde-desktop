export type DragItemType = 'app' | 'file' | 'folder';

export type DropTargetType = 'launcher-folder' | 'filesystem-folder' | 'desktop' | 'available-apps';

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
  };
}

export interface DropTarget {
  type: DropTargetType;
  id: string;
  name: string;
  accepts: DragItemType[];
}

export interface DragDropContextValue {
  activeItem: DragItemData | null;
  overTarget: DropTarget | null;
}
