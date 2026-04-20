import type { DragItemType, DropTargetType } from './types';

export const DRAG_ITEM_TYPES: Record<string, DragItemType> = {
  APP: 'app',
  FILE: 'file',
  FOLDER: 'folder',
};

export const DROP_TARGET_TYPES: Record<string, DropTargetType> = {
  LAUNCHER_FOLDER: 'launcher-folder',
  FILESYSTEM_FOLDER: 'filesystem-folder',
  DESKTOP: 'desktop',
  AVAILABLE_APPS: 'available-apps',
  WINDOW: 'window',
};

export const ACCEPTED_TYPES: Record<DropTargetType, DragItemType[]> = {
  'launcher-folder': ['app'],
  'filesystem-folder': ['file', 'folder'],
  desktop: ['file', 'folder', 'app'],
  'available-apps': ['app'],
  window: ['file'],
};
