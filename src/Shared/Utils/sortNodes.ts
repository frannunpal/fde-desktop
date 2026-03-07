import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { DesktopIconEntity } from '@/Shared/Interfaces/IDesktopIcon';

/**
 * Sorts an array of filesystem nodes: folders first, then files, each group
 * sorted alphabetically by name (locale-aware, case-insensitive).
 */
export const sortNodes = (nodes: FSNode[]): FSNode[] => {
  const folders = nodes.filter(n => n.type === 'folder');
  const files = nodes.filter(n => n.type === 'file');
  const byName = (a: FSNode, b: FSNode) => a.name.localeCompare(b.name);
  return [...folders.sort(byName), ...files.sort(byName)];
};

export const SortOptions = {
  BY_TYPE: 'byType',
  BY_NAME: 'byName',
  BY_DATE: 'byDate',
} as const;

export type SortOption = (typeof SortOptions)[keyof typeof SortOptions];

function getIconType(icon: DesktopIconEntity): 'app' | 'folder' | 'file' {
  if (!icon.nodeId) return 'app';
  return icon.appId === 'files' ? 'folder' : 'file';
}

/**
 * Sorts desktop icons: apps first, then folders, then files.
 * Each group is sorted alphabetically by name (locale-aware).
 */
export const sortDesktopIcons = (icons: DesktopIconEntity[]): DesktopIconEntity[] => {
  const typeOrder = { app: 0, folder: 1, file: 2 };
  return [...icons].sort((a, b) => {
    const typeA = getIconType(a);
    const typeB = getIconType(b);
    if (typeA !== typeB) return typeOrder[typeA] - typeOrder[typeB];
    return a.name.localeCompare(b.name);
  });
};
