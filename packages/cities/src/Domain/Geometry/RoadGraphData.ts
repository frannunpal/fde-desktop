/**
 * RoadGraphData — Serializable road network graph for pathfinding
 *
 * The generation pipeline builds an in-memory Graph (Domain/Geometry/Graph.ts)
 * for polygon finding. This module serializes it into a plain structure that
 * can cross the worker boundary and feed the simulation Pathfinder.
 */

import { Vector2 } from 'three';
import type { Graph, Node } from '../Geometry/Graph';

export interface RoadGraphNode {
  x: number;
  y: number;
}

export interface RoadGraphEdge {
  /** Index into nodes */
  from: number;
  /** Index into nodes */
  to: number;
  /** Euclidean distance (world units) */
  length: number;
}

export interface RoadGraphData {
  nodes: RoadGraphNode[];
  edges: RoadGraphEdge[];
}

/**
 * Serialize a Graph into plain data. Node indices are stable:
 * edges reference nodes by their position in the `nodes` array.
 */
export function serializeRoadGraph(graph: Graph): RoadGraphData {
  const nodes: RoadGraphNode[] = graph.nodes.map(n => ({ x: n.value.x, y: n.value.y }));

  // Index lookup: position of a node in graph.nodes
  const indexOf = new Map<Node, number>();
  graph.nodes.forEach((n, i) => indexOf.set(n, i));

  const edges: RoadGraphEdge[] = [];
  const seen = new Set<string>();

  for (const node of graph.nodes) {
    const from = indexOf.get(node);
    if (from === undefined) continue;
    for (const neighbor of node.neighbors) {
      const to = indexOf.get(neighbor);
      if (to === undefined) continue;
      const key = from < to ? `${from}-${to}` : `${to}-${from}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const dx = nodes[to].x - nodes[from].x;
      const dy = nodes[to].y - nodes[from].y;
      edges.push({ from, to, length: Math.hypot(dx, dy) });
    }
  }

  return { nodes, edges };
}

/**
 * Build an adjacency list (node index → neighbor indices) for A*.
 */
export function buildAdjacency(graph: RoadGraphData): number[][] {
  const adj: number[][] = Array.from({ length: graph.nodes.length }, () => []);
  for (const edge of graph.edges) {
    adj[edge.from].push(edge.to);
    adj[edge.to].push(edge.from);
  }
  return adj;
}

/**
 * Find the closest node index to a world-space point.
 */
export function closestNode(graph: RoadGraphData, point: Vector2): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < graph.nodes.length; i++) {
    const dx = graph.nodes[i].x - point.x;
    const dy = graph.nodes[i].y - point.y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

/**
 * Validate integrity: every edge references existing nodes.
 */
export function validateRoadGraph(graph: RoadGraphData): boolean {
  if (graph.nodes.length === 0) return true;
  for (const edge of graph.edges) {
    if (edge.from < 0 || edge.from >= graph.nodes.length) return false;
    if (edge.to < 0 || edge.to >= graph.nodes.length) return false;
  }
  return true;
}
