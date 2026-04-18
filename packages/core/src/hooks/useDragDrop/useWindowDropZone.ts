import { useContext } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { DragDropStateContext } from './DragDropStateContext';
import { ACCEPTED_TYPES } from './constants';
import { getAppIdForMime } from '../../utils/getAppIdForMime';
import type { DropTarget } from './types';

interface UseWindowDropZoneOptions {
  windowId: string;
  appId: string;
  currentFolderId?: string | null;
}

interface UseWindowDropZoneReturn {
  setNodeRef: (node: HTMLElement | null) => void;
  isOver: boolean;
  isDragging: boolean;
  isCompatible: boolean;
  isIncompatible: boolean;
}

export function useWindowDropZone({
  windowId,
  appId,
  currentFolderId,
}: UseWindowDropZoneOptions): UseWindowDropZoneReturn {
  const context = useContext(DragDropStateContext);
  const activeItem = context?.activeItem ?? null;
  const isDragging = activeItem !== null;

  const activeMimeType = activeItem?.metadata?.mimeType;
  const isFileDrag = activeItem?.type === 'file';
  const isFolderDrag = activeItem?.type === 'folder';

  const isFilesApp = appId === 'files';

  const isCompatible = isFilesApp
    ? isFileDrag
    : isFileDrag && Boolean(activeMimeType) && getAppIdForMime(activeMimeType!) === appId;

  const isIncompatible = isFilesApp
    ? isFolderDrag
    : (isFileDrag && Boolean(activeMimeType) && !isCompatible) || isFolderDrag;

  const { setNodeRef, isOver } = useDroppable({
    id: `window-drop-${windowId}`,
    data: {
      type: 'window',
      id: `window-drop-${windowId}`,
      name: appId,
      accepts: ACCEPTED_TYPES['window'],
      metadata: { appId, currentFolderId, isCompatible },
    } satisfies DropTarget,
  });

  return { setNodeRef, isOver, isDragging, isCompatible, isIncompatible };
}
