import type { FSNode } from '../types';

export type Breadcrumb = { id: string | null; name: string };

export const buildBreadcrumbs = (
  currentFolderId: string | null,
  fsNodes: FSNode[],
): Breadcrumb[] => {
  const crumbs: Breadcrumb[] = [{ id: null, name: 'Home' }];
  let id: string | null = currentFolderId;
  const trail: Breadcrumb[] = [];
  while (id !== null) {
    const node = fsNodes.find(n => n.id === id);
    if (!node) break;
    trail.unshift({ id: node.id, name: node.name });
    id = node.parentId;
  }
  return [...crumbs, ...trail];
};
