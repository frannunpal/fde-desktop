/**
 * sceneDebugStore - Zustand store for SceneDebugger runtime state
 *
 * Holds scene tree data scanned from Three.js scene.children,
 * selected object ID, and UI preferences.
 * NOT persisted — runtime state only.
 *
 * showBoundingBox and showWireframe live in citiesStore (Theatre Debug group).
 */

import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MaterialData {
  color: string; // hex string e.g. '#ff0000'
  roughness: number;
  metalness: number;
  opacity: number;
  wireframe: boolean;
}

export interface SceneTreeNode {
  id: string; // Three.js UUID
  name: string;
  type: string; // 'Mesh' | 'Group' | 'Light' | etc.
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  visible: boolean;
  childIds: string[];
  material: MaterialData | null; // null if not a Mesh
}

export interface SceneStats {
  fps: number;
  triangles: number;
  calls: number;
}

export type SceneTreeMap = Record<string, SceneTreeNode>;

export interface SceneDebugState {
  /** Flat map of all scene objects by UUID */
  sceneTree: SceneTreeMap;
  /** Root node IDs (top-level objects in scene) */
  rootNodeIds: string[];
  /** Currently selected object UUID */
  selectedObjectId: string | null;
  /** Search filter string */
  searchQuery: string;
  /** Expanded node IDs for tree view */
  expandedNodeIds: Set<string>;
  /** Live render stats */
  stats: SceneStats;
}

export interface SceneDebugActions {
  /** Replace entire scene tree (called by scanner on tick) */
  setSceneTree: (tree: SceneTreeMap, rootNodeIds: string[]) => void;
  /** Select an object by UUID */
  selectObject: (id: string | null) => void;
  /** Update search query */
  setSearchQuery: (query: string) => void;
  /** Toggle node expansion */
  toggleNodeExpanded: (id: string) => void;
  /** Update live stats (called by scanner each frame) */
  setStats: (stats: SceneStats) => void;
  /**
   * Imperatively update a node's visibility in the store snapshot.
   * The scanner will re-read the real value on next tick anyway.
   */
  setNodeVisible: (id: string, visible: boolean) => void;
  /** Reset all state */
  reset: () => void;
}

const INITIAL_STATE: SceneDebugState = {
  sceneTree: {},
  rootNodeIds: [],
  selectedObjectId: null,
  searchQuery: '',
  expandedNodeIds: new Set<string>(),
  stats: { fps: 0, triangles: 0, calls: 0 },
};

export const useSceneDebugStore = create<SceneDebugState & SceneDebugActions>((set, get) => ({
  ...INITIAL_STATE,

  setSceneTree: (tree, rootNodeIds) => set({ sceneTree: tree, rootNodeIds }),

  selectObject: id => set({ selectedObjectId: id }),

  setSearchQuery: query => set({ searchQuery: query }),

  toggleNodeExpanded: id => {
    const { expandedNodeIds } = get();
    const newSet = new Set(expandedNodeIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    set({ expandedNodeIds: newSet });
  },

  setStats: stats => set({ stats }),

  setNodeVisible: (id, visible) =>
    set(s => {
      const node = s.sceneTree[id];
      if (!node) return s;
      return { sceneTree: { ...s.sceneTree, [id]: { ...node, visible } } };
    }),

  reset: () => set(INITIAL_STATE),
}));

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

/** Get the currently selected node, if any */
export function getSelectedNode(state: SceneDebugState): SceneTreeNode | null {
  if (!state.selectedObjectId) return null;
  return state.sceneTree[state.selectedObjectId] ?? null;
}

/** Check if a node is expanded */
export function isNodeExpanded(state: SceneDebugState, nodeId: string): boolean {
  return state.expandedNodeIds.has(nodeId);
}

/** Get children IDs for a node */
export function getNodeChildrenIds(state: SceneDebugState, nodeId: string): string[] {
  const node = state.sceneTree[nodeId];
  return node?.childIds ?? [];
}

/** Filter root nodes by search query */
export function getFilteredRootNodeIds(state: SceneDebugState): string[] {
  const { rootNodeIds, sceneTree, searchQuery } = state;
  if (!searchQuery.trim()) return rootNodeIds;

  const query = searchQuery.toLowerCase();
  const matchingIds = new Set<string>();

  for (const [id, node] of Object.entries(sceneTree)) {
    if (node.name.toLowerCase().includes(query) || node.type.toLowerCase().includes(query)) {
      matchingIds.add(id);
    }
  }

  const visibleIds = new Set<string>();
  for (const matchId of matchingIds) {
    let currentId: string | null = matchId;
    const path: string[] = [];
    while (currentId) {
      path.push(currentId);
      const node = sceneTree[currentId];
      if (!node) break;
      currentId = null;
      for (const [parentId, parent] of Object.entries(sceneTree)) {
        if (parent.childIds.includes(currentId ?? '')) {
          currentId = parentId;
          break;
        }
      }
    }
    for (const id of path) visibleIds.add(id);
  }

  return rootNodeIds.filter(id => {
    const node = sceneTree[id];
    if (!node) return false;
    const checkVisibility = (nodeId: string): boolean => {
      if (visibleIds.has(nodeId)) return true;
      const n = sceneTree[nodeId];
      if (!n) return false;
      return n.childIds.some(checkVisibility);
    };
    return checkVisibility(id);
  });
}
