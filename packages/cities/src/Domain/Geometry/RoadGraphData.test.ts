import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import { Graph } from './Graph';
import {
  serializeRoadGraph,
  buildAdjacency,
  closestNode,
  validateRoadGraph,
} from './RoadGraphData';

function makeGraph(): Graph {
  // Square loop — no dangling nodes survive deleteDanglingNodes:
  // (0,0)-(10,0)-(10,10)-(0,10)-(0,0)
  const streamlines: Vector2[][] = [
    [
      new Vector2(0, 0),
      new Vector2(10, 0),
      new Vector2(10, 10),
      new Vector2(0, 10),
      new Vector2(0, 0),
    ],
  ];
  return new Graph(streamlines, 1, true);
}

describe('RoadGraphData', () => {
  it('serializes a graph with nodes and edges', () => {
    const graph = makeGraph();
    const data = serializeRoadGraph(graph);
    expect(data.nodes.length).toBeGreaterThanOrEqual(3);
    expect(data.edges.length).toBeGreaterThanOrEqual(2);
  });

  it('passes integrity validation', () => {
    const data = serializeRoadGraph(makeGraph());
    expect(validateRoadGraph(data)).toBe(true);
  });

  it('edge lengths match node distances', () => {
    const data = serializeRoadGraph(makeGraph());
    for (const edge of data.edges) {
      const a = data.nodes[edge.from];
      const b = data.nodes[edge.to];
      const expected = Math.hypot(b.x - a.x, b.y - a.y);
      expect(edge.length).toBeCloseTo(expected, 4);
    }
  });

  it('no duplicate undirected edges', () => {
    const data = serializeRoadGraph(makeGraph());
    const seen = new Set<string>();
    for (const edge of data.edges) {
      const key = edge.from < edge.to ? `${edge.from}-${edge.to}` : `${edge.to}-${edge.from}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it('buildAdjacency is symmetric and references valid indices', () => {
    const data = serializeRoadGraph(makeGraph());
    const adj = buildAdjacency(data);
    for (let i = 0; i < adj.length; i++) {
      for (const j of adj[i]) {
        expect(j).toBeGreaterThanOrEqual(0);
        expect(j).toBeLessThan(data.nodes.length);
        expect(adj[j]).toContain(i);
      }
    }
  });

  it('closestNode returns nearest node', () => {
    const data = serializeRoadGraph(makeGraph());
    const idx = closestNode(data, new Vector2(10.2, 0.1));
    const node = data.nodes[idx];
    expect(Math.hypot(node.x - 10, node.y - 0)).toBeLessThan(1);
  });

  it('handles empty graph', () => {
    const empty: ReturnType<typeof serializeRoadGraph> = { nodes: [], edges: [] };
    expect(validateRoadGraph(empty)).toBe(true);
    expect(buildAdjacency(empty)).toEqual([]);
    expect(() => closestNode(empty, new Vector2(0, 0))).not.toThrow();
  });
});
