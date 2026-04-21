import type { DragItemData, DragItemType, DropTargetType } from './types';

export function buildDragItem(params: {
  id: string;
  name: string;
  type: DragItemType;
  sourceId: string;
  sourceType: DropTargetType;
  mimeType?: string;
}): DragItemData {
  return {
    type: params.type,
    id: params.id,
    name: params.name,
    sourceId: params.sourceId,
    sourceType: params.sourceType,
    metadata: params.mimeType ? { mimeType: params.mimeType } : undefined,
  };
}
