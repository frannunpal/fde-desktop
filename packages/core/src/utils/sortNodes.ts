import type { FSNode } from '../types';
import type { DesktopIconEntity } from '../interfaces';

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

export type DesktopSortMode = 'default' | 'name-asc' | 'name-desc' | 'type';

function getIconType(icon: DesktopIconEntity): 'app' | 'folder' | 'file' {
  if (!icon.nodeId) return 'app';
  return icon.appId === 'files' ? 'folder' : 'file';
}

const TYPE_ORDER: Record<'app' | 'folder' | 'file', number> = { app: 0, folder: 1, file: 2 };

export { TYPE_ORDER };

export function sortDesktopIcons(
  icons: DesktopIconEntity[],
  desktopAppsOrder?: readonly string[],
): DesktopIconEntity[] {
  return [...icons].sort((a, b) => {
    const typeA = getIconType(a);
    const typeB = getIconType(b);

    if (typeA !== typeB) return TYPE_ORDER[typeA] - TYPE_ORDER[typeB];

    if (typeA === 'app') {
      if (!desktopAppsOrder) return a.name.localeCompare(b.name);
      const indexA = desktopAppsOrder.indexOf(a.appId as (typeof desktopAppsOrder)[number]);
      const indexB = desktopAppsOrder.indexOf(b.appId as (typeof desktopAppsOrder)[number]);
      const posA = indexA === -1 ? Infinity : indexA;
      const posB = indexB === -1 ? Infinity : indexB;
      return posA - posB;
    }

    return a.name.localeCompare(b.name);
  });
}

export const sortDesktopIconsByMode = (
  icons: DesktopIconEntity[],
  mode: DesktopSortMode,
): DesktopIconEntity[] => {
  switch (mode) {
    case 'default':
      return sortDesktopIcons(icons);
    case 'name-asc':
      return [...icons].sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return [...icons].sort((a, b) => b.name.localeCompare(a.name));
    case 'type':
      return [...icons].sort((a, b) => {
        const typeA = getIconType(a);
        const typeB = getIconType(b);
        if (typeA !== typeB) return TYPE_ORDER[typeA] - TYPE_ORDER[typeB];
        return a.name.localeCompare(b.name);
      });
    default:
      return sortDesktopIcons(icons);
  }
};

export const sortNodesByMode = (nodes: FSNode[], mode: DesktopSortMode): FSNode[] => {
  switch (mode) {
    case 'default':
    case 'type':
      return sortNodes(nodes);
    case 'name-asc':
      return [...nodes].sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return [...nodes].sort((a, b) => b.name.localeCompare(a.name));
    default:
      return sortNodes(nodes);
  }
};
