/**
 * sceneGraphDB Tests
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveSceneGraph,
  loadSceneGraph,
  deleteSceneGraph,
  listSceneGraphKeys,
} from './sceneGraphDB';

const TEST_KEY = 'test-key';

describe('sceneGraphDB', () => {
  beforeEach(async () => {
    // Clean up any leftover test data
    await deleteSceneGraph(TEST_KEY);
    await deleteSceneGraph('other-key');
  });

  describe('saveSceneGraph / loadSceneGraph', () => {
    it('saves and loads a simple value', async () => {
      const data = { hello: 'world', num: 42 };
      const saved = await saveSceneGraph(TEST_KEY, data);
      expect(saved).toBe(true);

      const loaded = await loadSceneGraph<typeof data>(TEST_KEY);
      expect(loaded).toEqual(data);
    });

    it('saves and loads an array', async () => {
      const data = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
      await saveSceneGraph(TEST_KEY, data);

      const loaded = await loadSceneGraph<typeof data>(TEST_KEY);
      expect(loaded).toHaveLength(3);
      expect(loaded![1].id).toBe('b');
    });

    it('returns null for nonexistent key', async () => {
      const result = await loadSceneGraph('nonexistent-key');
      expect(result).toBeNull();
    });

    it('overwrites existing data on save with same key', async () => {
      await saveSceneGraph(TEST_KEY, { version: 1 });
      await saveSceneGraph(TEST_KEY, { version: 2 });

      const loaded = await loadSceneGraph<{ version: number }>(TEST_KEY);
      expect(loaded?.version).toBe(2);
    });
  });

  describe('deleteSceneGraph', () => {
    it('deletes existing data', async () => {
      await saveSceneGraph(TEST_KEY, { data: 'test' });
      const deleted = await deleteSceneGraph(TEST_KEY);
      expect(deleted).toBe(true);

      const loaded = await loadSceneGraph(TEST_KEY);
      expect(loaded).toBeNull();
    });

    it('returns true when deleting nonexistent key', async () => {
      const result = await deleteSceneGraph('nonexistent');
      expect(result).toBe(true);
    });
  });

  describe('listSceneGraphKeys', () => {
    it('returns empty array when no data', async () => {
      const keys = await listSceneGraphKeys();
      expect(Array.isArray(keys)).toBe(true);
    });

    it('lists saved keys', async () => {
      await saveSceneGraph(TEST_KEY, 1);
      await saveSceneGraph('other-key', 2);

      const keys = await listSceneGraphKeys();
      expect(keys).toContain(TEST_KEY);
      expect(keys).toContain('other-key');
    });
  });

  describe('edge cases', () => {
    it('handles null data', async () => {
      const saved = await saveSceneGraph(TEST_KEY, null);
      expect(saved).toBe(true);

      const loaded = await loadSceneGraph(TEST_KEY);
      expect(loaded).toBeNull();
    });

    it('handles boolean data', async () => {
      await saveSceneGraph(TEST_KEY, true);
      const loaded = await loadSceneGraph<boolean>(TEST_KEY);
      expect(loaded).toBe(true);
    });

    it('handles large nested objects', async () => {
      const large = {
        nodes: Array.from({ length: 100 }, (_, i) => ({
          id: `node-${i}`,
          schemaType: 'directional-light',
          label: `Light ${i}`,
          enabled: true,
          visible: true,
          values: {
            color: '#ffffff',
            intensity: 0.5 + Math.random(),
            directionX: Math.random(),
            directionY: Math.random(),
            directionZ: Math.random(),
            castShadow: i % 2 === 0,
          },
        })),
      };

      await saveSceneGraph(TEST_KEY, large);
      const loaded = await loadSceneGraph<typeof large>(TEST_KEY);
      expect(loaded?.nodes).toHaveLength(100);
      expect(loaded!.nodes[0].id).toBe('node-0');
      expect(loaded!.nodes[99].id).toBe('node-99');
    });
  });
});
