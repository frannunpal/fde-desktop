import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { Pathfinder, positionAlongPath } from './Pathfinder';
import type { RoadGraphData } from './RoadGraphData';

// Grid graph 3×3 (nodes 0-8):
// 0-1-2
// | | |
// 3-4-5
// | | |
// 6-7-8
function gridGraph(): RoadGraphData {
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    x: (i % 3) * 10,
    y: Math.floor(i / 3) * 10,
  }));
  const edges: RoadGraphData['edges'] = [];
  const link = (a: number, b: number) => {
    const dx = nodes[b].x - nodes[a].x;
    const dy = nodes[b].y - nodes[a].y;
    edges.push({ from: a, to: b, length: Math.hypot(dx, dy) });
  };
  // horizontal
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) link(r * 3 + c, r * 3 + c + 1);
  }
  // vertical
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 2; r++) link(r * 3 + c, (r + 1) * 3 + c);
  }
  return { nodes, edges };
}

describe('Pathfinder', () => {
  let pf: Pathfinder;

  beforeEach(() => {
    pf = new Pathfinder(gridGraph());
  });

  it('finds a path between adjacent nodes', () => {
    const path = pf.findPath(new Vector2(0, 0), new Vector2(10, 0));
    expect(path.length).toBeGreaterThanOrEqual(2);
    expect(path[0]).toEqual(new Vector2(0, 0));
    expect(path[path.length - 1]).toEqual(new Vector2(10, 0));
  });

  it('finds a path across the grid (0,0 → 20,20)', () => {
    const path = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    expect(path.length).toBeGreaterThanOrEqual(2);
    expect(path[path.length - 1]).toEqual(new Vector2(20, 20));
    // Path length should be reasonable: at most ~40 units (Manhattan = 40)
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += path[i].distanceTo(path[i - 1]);
    }
    expect(total).toBeLessThanOrEqual(45);
  });

  it('returns a straight line when graph is empty', () => {
    const empty = new Pathfinder({ nodes: [], edges: [] });
    const path = empty.findPath(new Vector2(0, 0), new Vector2(5, 5));
    expect(path).toEqual([new Vector2(0, 0), new Vector2(5, 5)]);
  });

  it('caches repeated routes', () => {
    const a = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    const b = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    expect(a).toEqual(b);
  });

  it('clearCache allows recomputation', () => {
    const a = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    pf.clearCache();
    const b = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    expect(a).toEqual(b);
  });

  it('handles same start and end', () => {
    const path = pf.findPath(new Vector2(10, 10), new Vector2(10, 10));
    expect(path.length).toBeGreaterThanOrEqual(1);
    expect(path[0]).toEqual(new Vector2(10, 10));
  });

  it('returns cloned vectors (no shared mutation)', () => {
    const a = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    a[0].x = 999;
    const b = pf.findPath(new Vector2(0, 0), new Vector2(20, 20));
    expect(b[0].x).toBe(0);
  });
});

describe('positionAlongPath', () => {
  const path = [new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10)];

  it('returns start at distance 0', () => {
    const p = positionAlongPath(path, 0);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });

  it('interpolates along the first segment', () => {
    const p = positionAlongPath(path, 5);
    expect(p.x).toBeCloseTo(5);
    expect(p.y).toBeCloseTo(0);
  });

  it('interpolates along the second segment', () => {
    const p = positionAlongPath(path, 15);
    expect(p.x).toBeCloseTo(10);
    expect(p.y).toBeCloseTo(5);
  });

  it('clamps to the end for over-length distances', () => {
    const p = positionAlongPath(path, 100);
    expect(p.x).toBeCloseTo(10);
    expect(p.y).toBeCloseTo(10);
  });

  it('handles single-point paths', () => {
    const p = positionAlongPath([new Vector2(3, 4)], 5);
    expect(p.x).toBeCloseTo(3);
    expect(p.y).toBeCloseTo(4);
  });

  it('handles empty paths', () => {
    const p = positionAlongPath([], 5);
    expect(p.x).toBe(0);
    expect(p.y).toBe(0);
  });

  it('returns the path origin for negative distances (rewind safety)', () => {
    // Reverse ticks must never extrapolate behind the path start (lerp t < 0
    // produced NaN/gigantic positions that poisoned the R3F buffers).
    const p = positionAlongPath(path, -10);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });
});
