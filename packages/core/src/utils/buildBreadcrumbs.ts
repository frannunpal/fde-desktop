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

export const buildPath = (folderId: string | null, fsNodes: FSNode[]): string => {
  const crumbs: string[] = ['/home'];
  let id: string | null = folderId;
  const trail: string[] = [];
  while (id !== null) {
    const node = fsNodes.find(n => n.id === id);
    if (!node) break;
    trail.unshift(node.name);
    id = node.parentId;
  }
  return [...crumbs, ...trail].join('/');
};
