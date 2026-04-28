/**
 * sceneDebugStore tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useSceneDebugStore, getSelectedNode, type SceneTreeNode } from './sceneDebugStore';

const makeNode = (id: string, overrides: Partial<SceneTreeNode> = {}): SceneTreeNode => ({
  id,
  name: id,
  type: 'Mesh',
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
  visible: true,
  childIds: [],
  material: null,
  ...overrides,
});

describe('sceneDebugStore', () => {
  beforeEach(() => {
    useSceneDebugStore.getState().reset();
  });

  describe('initial state', () => {
    it('should have empty sceneTree', () => {
      const state = useSceneDebugStore.getState();
      expect(state.sceneTree).toEqual({});
      expect(state.rootNodeIds).toEqual([]);
      expect(state.selectedObjectId).toBeNull();
    });

    it('should have zeroed stats', () => {
      const { stats } = useSceneDebugStore.getState();
      expect(stats).toEqual({ fps: 0, triangles: 0, calls: 0 });
    });
  });

  describe('setSceneTree', () => {
    it('should update sceneTree and rootNodeIds', () => {
      // Arrange
      const tree = {
        'node-1': makeNode('node-1', { childIds: ['node-2'] }),
        'node-2': makeNode('node-2', { position: { x: 1, y: 2, z: 3 } }),
      };

      // Act
      useSceneDebugStore.getState().setSceneTree(tree, ['node-1']);

      // Assert
      const state = useSceneDebugStore.getState();
      expect(state.sceneTree).toEqual(tree);
      expect(state.rootNodeIds).toEqual(['node-1']);
    });
  });

  describe('selectObject', () => {
    it('should update selectedObjectId', () => {
      // Act
      useSceneDebugStore.getState().selectObject('test-id');

      // Assert
      expect(useSceneDebugStore.getState().selectedObjectId).toBe('test-id');
    });

    it('should allow null selection', () => {
      // Arrange
      useSceneDebugStore.getState().selectObject('test-id');

      // Act
      useSceneDebugStore.getState().selectObject(null);

      // Assert
      expect(useSceneDebugStore.getState().selectedObjectId).toBeNull();
    });
  });

  describe('setSearchQuery', () => {
    it('should update searchQuery', () => {
      // Act
      useSceneDebugStore.getState().setSearchQuery('Mesh');

      // Assert
      expect(useSceneDebugStore.getState().searchQuery).toBe('Mesh');
    });
  });

  describe('toggleNodeExpanded', () => {
    it('should add node to expandedNodeIds', () => {
      // Act
      useSceneDebugStore.getState().toggleNodeExpanded('node-1');

      // Assert
      expect(useSceneDebugStore.getState().expandedNodeIds.has('node-1')).toBe(true);
    });

    it('should remove node from expandedNodeIds when toggled again', () => {
      // Arrange
      useSceneDebugStore.getState().toggleNodeExpanded('node-1');

      // Act
      useSceneDebugStore.getState().toggleNodeExpanded('node-1');

      // Assert
      expect(useSceneDebugStore.getState().expandedNodeIds.has('node-1')).toBe(false);
    });
  });

  describe('setStats', () => {
    it('should update render stats', () => {
      // Arrange
      const stats = { fps: 60, triangles: 50000, calls: 42 };

      // Act
      useSceneDebugStore.getState().setStats(stats);

      // Assert
      expect(useSceneDebugStore.getState().stats).toEqual(stats);
    });
  });

  describe('setNodeVisible', () => {
    it('should update visibility of a node in the tree', () => {
      // Arrange
      const tree = { 'node-1': makeNode('node-1', { visible: true }) };
      useSceneDebugStore.getState().setSceneTree(tree, ['node-1']);

      // Act
      useSceneDebugStore.getState().setNodeVisible('node-1', false);

      // Assert
      expect(useSceneDebugStore.getState().sceneTree['node-1'].visible).toBe(false);
    });

    it('should be a no-op for unknown id', () => {
      // Arrange
      const tree = { 'node-1': makeNode('node-1') };
      useSceneDebugStore.getState().setSceneTree(tree, ['node-1']);

      // Act
      useSceneDebugStore.getState().setNodeVisible('unknown', false);

      // Assert — tree unchanged
      expect(useSceneDebugStore.getState().sceneTree['node-1'].visible).toBe(true);
    });
  });

  describe('getSelectedNode', () => {
    it('should return null when no selection', () => {
      expect(getSelectedNode(useSceneDebugStore.getState())).toBeNull();
    });

    it('should return selected node', () => {
      // Arrange
      const tree = { 'node-1': makeNode('node-1', { name: 'TestMesh' }) };
      useSceneDebugStore.getState().setSceneTree(tree, ['node-1']);
      useSceneDebugStore.getState().selectObject('node-1');

      // Act
      const node = getSelectedNode(useSceneDebugStore.getState());

      // Assert
      expect(node?.name).toBe('TestMesh');
    });
  });
});
