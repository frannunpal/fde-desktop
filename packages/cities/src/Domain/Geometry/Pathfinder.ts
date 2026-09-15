/**
 * Pathfinder — A* over the serialized road graph
 *
 * Finds shortest paths between world-space points by connecting them
 * to the closest graph nodes and running A* on the road network.
 * Paths are cached by (from,to) key — citizens repeat daily routes.
 */

import { Vector2 } from 'three';
import { buildAdjacency, closestNode, type RoadGraphData } from './RoadGraphData';

interface AStarNode {
  /** index into graph.nodes */
  idx: number;
  g: number;
  f: number;
  parent: number;
}

export class Pathfinder {
  private adj: number[][];
  private nodes: RoadGraphData['nodes'];
  private graph: RoadGraphData;
  private cache = new Map<string, Vector2[]>();

  constructor(graph: RoadGraphData) {
    this.graph = graph;
    this.adj = buildAdjacency(graph);
    this.nodes = graph.nodes;
  }

  /**
   * Find a path from `from` to `to` through the road network.
   * Returns a polyline including both endpoints.
   * Falls back to a straight line if the graph is empty.
   */
  findPath(from: Vector2, to: Vector2): Vector2[] {
    if (this.nodes.length === 0) {
      return [from.clone(), to.clone()];
    }

    const fromKey = `${from.x.toFixed(2)},${from.y.toFixed(2)}`;
    const toKey = `${to.x.toFixed(2)},${to.y.toFixed(2)}`;
    const key = `${fromKey}|${toKey}`;
    const cached = this.cache.get(key);
    if (cached) return cached.map(v => v.clone());

    const startIdx = closestNode(this.graph, from);
    const goalIdx = closestNode(this.graph, to);

    const path = this.astar(startIdx, goalIdx);

    // Build polyline: from → nodes → to
    let result: Vector2[];
    if (path.length === 0) {
      result = [from.clone(), to.clone()];
    } else {
      result = [from.clone()];
      for (const idx of path) {
        result.push(new Vector2(this.nodes[idx].x, this.nodes[idx].y));
      }
      result.push(to.clone());
    }

    // Trim duplicate consecutive points (e.g. from == first node)
    const trimmed: Vector2[] = [];
    for (const v of result) {
      const last = trimmed[trimmed.length - 1];
      if (!last || !last.equals(v)) trimmed.push(v);
    }

    this.cache.set(key, trimmed);
    return trimmed.map(v => v.clone());
  }

  /** Clear the path cache (call when city changes) */
  clearCache(): void {
    this.cache.clear();
  }

  private astar(startIdx: number, goalIdx: number): number[] {
    if (startIdx === goalIdx) return [startIdx];

    const open: AStarNode[] = [];
    const closed = new Set<number>();
    const gScore = new Map<number, number>();
    const parent = new Map<number, number>();

    gScore.set(startIdx, 0);
    open.push({ idx: startIdx, g: 0, f: this.heuristic(startIdx, goalIdx), parent: -1 });

    while (open.length > 0) {
      // Pop node with lowest f
      let best = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[best].f) best = i;
      }
      const current = open[best];
      open.splice(best, 1);

      if (current.idx === goalIdx) {
        // Reconstruct
        const path: number[] = [goalIdx];
        let p = goalIdx;
        while (parent.has(p)) {
          p = parent.get(p)!;
          path.push(p);
        }
        return path.reverse();
      }

      if (closed.has(current.idx)) continue;
      closed.add(current.idx);

      for (const neighbor of this.adj[current.idx]) {
        if (closed.has(neighbor)) continue;
        const edgeLen = this.edgeLength(current.idx, neighbor);
        const tentativeG = (gScore.get(current.idx) ?? 0) + edgeLen;
        if (tentativeG < (gScore.get(neighbor) ?? Infinity)) {
          gScore.set(neighbor, tentativeG);
          parent.set(neighbor, current.idx);
          open.push({
            idx: neighbor,
            g: tentativeG,
            f: tentativeG + this.heuristic(neighbor, goalIdx),
            parent: current.idx,
          });
        }
      }
    }

    return [];
  }

  private heuristic(a: number, b: number): number {
    const na = this.nodes[a];
    const nb = this.nodes[b];
    return Math.hypot(nb.x - na.x, nb.y - na.y);
  }

  private edgeLength(a: number, b: number): number {
    const na = this.nodes[a];
    const nb = this.nodes[b];
    return Math.hypot(nb.x - na.x, nb.y - na.y);
  }
}

/**
 * Interpolate a position along a path at a given distance travelled.
 * Returns the clamped position at `distance` units from the path start.
 */
export function positionAlongPath(path: Vector2[], distance: number): Vector2 {
  if (path.length === 0) return new Vector2(0, 0);
  if (path.length === 1) return path[0].clone();
  // Negative/clamped distances (rewind ticks) must never extrapolate behind
  // the path start — return the origin and let the caller's clamp handle it.
  if (distance <= 0) return path[0].clone();
  let remaining = distance;
  for (let i = 1; i < path.length; i++) {
    const segLen = path[i].distanceTo(path[i - 1]);
    if (remaining <= segLen) {
      const t = segLen === 0 ? 0 : remaining / segLen;
      return path[i - 1].clone().lerp(path[i], t);
    }
    remaining -= segLen;
  }
  return path[path.length - 1].clone();
}
