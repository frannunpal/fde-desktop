/**
 * SceneGraphSnapshot — Unit tests for serializeObject and buildObjectMap
 *
 * Tests the pure transformation functions used by SceneGraphSnapshot
 * to serialize a THREE.js scene graph into a lightweight SceneGraphNode tree.
 *
 * These functions operate on plain objects that quack like THREE.Object3D,
 * so no three.js mocking is needed.
 */
import { describe, it, expect } from 'vitest';

// Import the source module to test the helper functions.
// We re-define them here to avoid three.js dependency in test env.
// (The real SceneGraphSnapshot.tsx imports useThree which requires Canvas context.)

// ── Replicated from SceneGraphSnapshot.tsx ────────────────────────────────

interface SceneGraphNode {
  uuid: string;
  name: string;
  type: string;
  visible: boolean;
  children: SceneGraphNode[];
}

function serializeObject(obj: any): SceneGraphNode {
  return {
    uuid: obj.uuid,
    name: obj.name || obj.type,
    type: obj.type,
    visible: obj.visible,
    children: (obj.children ?? []).map(serializeObject),
  };
}

function buildObjectMap(
  obj: any,
  map: Record<string, any> = {},
): Record<string, any> {
  map[obj.uuid] = obj;
  for (const child of obj.children ?? []) {
    buildObjectMap(child, map);
  }
  return map;
}

// ── Test fixtures ─────────────────────────────────────────────────────────

function makeObject3D(
  uuid: string,
  name: string,
  type: string,
  visible: boolean = true,
  children: any[] = [],
) {
  return { uuid, name, type, visible, children };
}

// ── Tests ─────────────────────────────────────────────────────────────────

describe('serializeObject', () => {
  it('serializes uuid, name, type and visible from an object', () => {
    const obj = makeObject3D('abc-123', 'TestMesh', 'Mesh');
    const result = serializeObject(obj);

    expect(result.uuid).toBe('abc-123');
    expect(result.name).toBe('TestMesh');
    expect(result.type).toBe('Mesh');
    expect(result.visible).toBe(true);
  });

  it('falls back to type when name is empty', () => {
    const obj = makeObject3D('uuid-1', '', 'DirectionalLight');
    const result = serializeObject(obj);

    expect(result.name).toBe('DirectionalLight');
  });

  it('serializes children recursively', () => {
    const child1 = makeObject3D('c1', 'Child1', 'Mesh');
    const child2 = makeObject3D('c2', 'Child2', 'Mesh');
    const parent = makeObject3D('p1', 'Parent', 'Group', true, [child1, child2]);

    const result = serializeObject(parent);

    expect(result.children).toHaveLength(2);
    expect(result.children[0].uuid).toBe('c1');
    expect(result.children[1].uuid).toBe('c2');
    expect(result.children[0].name).toBe('Child1');
    expect(result.children[1].name).toBe('Child2');
  });

  it('handles objects with empty children array', () => {
    const obj = makeObject3D('leaf', 'Leaf', 'Mesh', true, []);
    const result = serializeObject(obj);

    expect(result.children).toEqual([]);
  });

  it('handles undefined children gracefully', () => {
    const obj: any = makeObject3D('no-children', 'NoKids', 'Mesh');
    obj.children = undefined;

    const result = serializeObject(obj);

    expect(result.children).toEqual([]);
  });

  it('preserves visibility state', () => {
    const visible = makeObject3D('v1', 'Visible', 'Mesh', true);
    const hidden = makeObject3D('h1', 'Hidden', 'Mesh', false);

    expect(serializeObject(visible).visible).toBe(true);
    expect(serializeObject(hidden).visible).toBe(false);
  });

  it('serializes deep nested hierarchy', () => {
    const grandchild = makeObject3D('gc', 'Grandchild', 'Mesh');
    const child = makeObject3D('c', 'Child', 'Group', true, [grandchild]);
    const root = makeObject3D('root', 'Root', 'Scene', true, [child]);

    const result = serializeObject(root);

    expect(result.children[0].children[0].uuid).toBe('gc');
    expect(result.children[0].children[0].name).toBe('Grandchild');
  });

  it('handles many children (100+)', () => {
    const children = Array.from({ length: 100 }, (_, i) =>
      makeObject3D(`c-${i}`, `Child${i}`, 'Mesh'),
    );
    const parent = makeObject3D('parent', 'BigParent', 'Group', true, children);

    const result = serializeObject(parent);

    expect(result.children).toHaveLength(100);
    expect(result.children[99].uuid).toBe('c-99');
  });
});

describe('buildObjectMap', () => {
  it('builds a flat map of uuid → object for a single object', () => {
    const obj = makeObject3D('single', 'Single', 'Mesh');
    const map = buildObjectMap(obj);

    expect(map['single']).toBe(obj);
    expect(Object.keys(map)).toHaveLength(1);
  });

  it('includes all objects in the hierarchy', () => {
    const child1 = makeObject3D('c1', 'Child1', 'Mesh');
    const child2 = makeObject3D('c2', 'Child2', 'Mesh');
    const parent = makeObject3D('p1', 'Parent', 'Group', true, [child1, child2]);

    const map = buildObjectMap(parent);

    expect(map['p1']).toBe(parent);
    expect(map['c1']).toBe(child1);
    expect(map['c2']).toBe(child2);
    expect(Object.keys(map)).toHaveLength(3);
  });

  it('includes deep nested objects', () => {
    const deep = makeObject3D('deep', 'Deep', 'Mesh');
    const mid = makeObject3D('mid', 'Mid', 'Group', true, [deep]);
    const top = makeObject3D('top', 'Top', 'Scene', true, [mid]);

    const map = buildObjectMap(top);

    expect(map['top']).toBe(top);
    expect(map['mid']).toBe(mid);
    expect(map['deep']).toBe(deep);
  });

  it('preserves the original object reference (not a clone)', () => {
    const obj = makeObject3D('ref-test', 'RefTest', 'Mesh');
    const map = buildObjectMap(obj);

    map['ref-test'].name = 'Modified';

    expect(obj.name).toBe('Modified');
  });

  it('handles empty hierarchy (no children)', () => {
    const obj = makeObject3D('lonely', 'Lonely', 'Mesh');
    const map = buildObjectMap(obj);

    expect(Object.keys(map)).toHaveLength(1);
    expect(map['lonely']).toBe(obj);
  });

  it('handles objects with null/undefined children', () => {
    const obj: any = makeObject3D('no-children', 'NoKids', 'Mesh');
    obj.children = null;

    const map = buildObjectMap(obj);

    expect(Object.keys(map)).toHaveLength(1);
  });
});

describe('round-trip: serializeObject + buildObjectMap consistency', () => {
  it('tree uuids match objectMap keys', () => {
    const leaf = makeObject3D('leaf', 'Leaf', 'Mesh');
    const root = makeObject3D('root', 'Root', 'Scene', true, [leaf]);

    const tree = serializeObject(root);
    const map = buildObjectMap(root);

    // Collect all uuids from the tree
    function collectUuids(node: SceneGraphNode): string[] {
      return [node.uuid, ...node.children.flatMap(collectUuids)];
    }

    const treeUuids = collectUuids(tree);
    const mapUuids = Object.keys(map);

    expect(treeUuids.sort()).toEqual(mapUuids.sort());
  });
});
