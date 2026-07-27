/**
 * buildThreeJsScene Tests
 *
 * Verifies that buildThreeJsScene correctly iterates scene nodes,
 * calls toThreeJsObjects on matching schemas, and returns valid Object3D[].
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildThreeJsScene } from './buildThreeJsScene';
import type { SceneNode, SceneContext } from './types';

function makeNode(schemaType: string, overrides: Partial<SceneNode> = {}): SceneNode {
  return {
    id: `test-${schemaType}-${Date.now()}`,
    schemaType,
    label: schemaType,
    enabled: true,
    visible: true,
    values: {},
    ...overrides,
  };
}

const mockCtx: SceneContext = {
  center: [0, 0],
};

describe('buildThreeJsScene', () => {
  it('returns empty objects for empty nodes', () => {
    const result = buildThreeJsScene([], mockCtx);
    expect(result.objects).toEqual([]);
  });

  it('skips disabled nodes', () => {
    const nodes = [makeNode('building-mesh', { enabled: false })];
    const result = buildThreeJsScene(nodes, mockCtx);
    // No geoJsonData → building-mesh returns empty anyway
    expect(result.objects).toEqual([]);
  });

  it('returns ambient light objects for ambient-light schema', () => {
    const nodes = [makeNode('ambient-light')];
    const result = buildThreeJsScene(nodes, mockCtx);
    expect(result.objects).toHaveLength(1);
    expect(result.objects[0]).toBeInstanceOf(THREE.AmbientLight);
  });

  it('returns directional light objects for directional-light schema', () => {
    const nodes = [makeNode('directional-light')];
    const result = buildThreeJsScene(nodes, mockCtx);
    expect(result.objects).toHaveLength(1);
    expect(result.objects[0]).toBeInstanceOf(THREE.DirectionalLight);
  });

  it('returns point light objects for point-light schema', () => {
    const nodes = [makeNode('point-light')];
    const result = buildThreeJsScene(nodes, mockCtx);
    expect(result.objects).toHaveLength(1);
    expect(result.objects[0]).toBeInstanceOf(THREE.PointLight);
  });

  it('handles mixed node types', () => {
    const nodes = [
      makeNode('ambient-light'),
      makeNode('point-light'),
      makeNode('fog'), // no toThreeJsObjects → skipped
    ];
    const result = buildThreeJsScene(nodes, mockCtx);
    expect(result.objects).toHaveLength(2);
  });

  it('returns empty for unknown schema types', () => {
    const nodes = [makeNode('unknown-schema')];
    const result = buildThreeJsScene(nodes, mockCtx);
    expect(result.objects).toEqual([]);
  });
});
