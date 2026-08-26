/**
 * explodedLayout tests.
 */
import { describe, it, expect } from 'vitest';
import { EXPLODED_GAP, nodeOffsetY, segmentOffsetY } from './explodedLayout';
import { buildDuctNetwork } from '../../Domain/Entities/DuctNetwork';
import type { DuctNode } from '../../Domain/Entities/DuctNode';

const network = buildDuctNetwork();

function makeNode(overrides: Partial<DuctNode> & { id: string }): DuctNode {
  return {
    position: { x: 0, y: 0, z: 0 },
    type: 'junction',
    isSupply: true,
    ...overrides,
  };
}

describe('nodeOffsetY', () => {
  it('returns 0 when exploded view is off', () => {
    expect(nodeOffsetY(makeNode({ id: 'x', floor: 2 }), false)).toBe(0);
  });

  it('lifts floor i by i*gap when exploded', () => {
    expect(nodeOffsetY(makeNode({ id: 'x', floor: 0 }), true)).toBe(0);
    expect(nodeOffsetY(makeNode({ id: 'x', floor: 1 }), true)).toBe(EXPLODED_GAP);
    expect(nodeOffsetY(makeNode({ id: 'x', floor: 2 }), true)).toBe(EXPLODED_GAP * 2);
  });

  it('treats missing floor as 0', () => {
    expect(nodeOffsetY(makeNode({ id: 'x' }), true)).toBe(0);
  });
});

describe('segmentOffsetY', () => {
  it('returns 0 when exploded view is off', () => {
    const seg = network.segments[0];
    expect(segmentOffsetY(seg, network, false)).toBe(0);
  });

  it('uses the destination node floor', () => {
    const seg = network.segments.find(s => s.id === 'seg-sj0-to-sj1')!;
    expect(segmentOffsetY(seg, network, true)).toBe(EXPLODED_GAP); // to = floor 1
  });

  it('returns 0 for undefined segment', () => {
    expect(segmentOffsetY(undefined, network, true)).toBe(0);
  });
});
