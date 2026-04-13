/**
 * Graph - Road network graph from streamlines
 *
 * Finds intersections between streamlines and creates a graph
 * of connected nodes for polygon finding.
 *
 * @see MapGenerator/src/ts/impl/graph.ts
 * @see ACTION_PLAN.md - Fase 4
 */

import { quadtree, type Quadtree } from 'd3-quadtree';
import { Vector2 } from 'three';
// @ts-ignore - isect doesn't have proper types
import * as isect from 'isect';

/**
 * Road segment between two points
 */
export interface Segment {
  from: Vector2;
  to: Vector2;
}

/**
 * Intersection point between segments
 */
export interface Intersection {
  point: Vector2;
  segments: Segment[];
}

/**
 * Graph node at intersection or streamline endpoint
 */
export class Node {
  public segments = new Set<Segment>();
  public adj: Node[] = [];

  constructor(
    public value: Vector2,
    public neighbors = new Set<Node>(),
  ) {}

  addSegment(segment: Segment): void {
    this.segments.add(segment);
  }

  addNeighbor(node: Node): void {
    if (node !== this) {
      this.neighbors.add(node);
      node.neighbors.add(this);
    }
  }
}

/**
 * Graph built from streamlines for polygon finding
 */
export class Graph {
  public nodes: Node[] = [];
  public intersections: Vector2[] = [];

  constructor(
    streamlines: Vector2[][],
    dstep: number,
    deleteDangling = false,
  ) {
    const intersections = this.detectIntersections(streamlines);

    const qt = quadtree<Node>()
      .x(n => n.value.x)
      .y(n => n.value.y);

    const nodeAddRadius = 0.001;

    // Add all segment start and endpoints
    for (const streamline of streamlines) {
      for (let i = 0; i < streamline.length; i++) {
        const node = new Node(streamline[i]);
        if (i > 0) {
          node.addSegment(this.vectorsToSegment(streamline[i - 1], streamline[i]));
        }
        if (i < streamline.length - 1) {
          node.addSegment(this.vectorsToSegment(streamline[i], streamline[i + 1]));
        }
        this.fuzzyAddToQuadtree(qt, node, nodeAddRadius);
      }
    }

    // Add all intersections
    for (const intersection of intersections) {
      const node = new Node(intersection.point);
      for (const s of intersection.segments) node.addSegment(s);
      this.fuzzyAddToQuadtree(qt, node, nodeAddRadius);
    }

    // Build node adjacency along streamlines
    for (const streamline of streamlines) {
      for (let i = 0; i < streamline.length - 1; i++) {
        const nodesAlongSegment = this.getNodesAlongSegment(
          this.vectorsToSegment(streamline[i], streamline[i + 1]),
          qt,
          nodeAddRadius,
          dstep,
        );

        if (nodesAlongSegment.length > 1) {
          for (let j = 0; j < nodesAlongSegment.length - 1; j++) {
            nodesAlongSegment[j].addNeighbor(nodesAlongSegment[j + 1]);
          }
        }
      }
    }

    // Process all nodes
    for (const n of qt.data()) {
      if (deleteDangling) {
        this.deleteDanglingNodes(n, qt);
      }
      n.adj = Array.from(n.neighbors);
    }

    this.nodes = qt.data();
  }

  /**
   * Detect intersections using isect library
   */
  private detectIntersections(streamlines: Vector2[][]): Intersection[] {
    const segments = this.streamlinesToSegments(streamlines);
    // @ts-ignore - isect types are incorrect
    const bush = isect.bush(segments, {});
    const detected = bush.run() as Array<{
      point: { x: number; y: number };
      segments: Array<{ from: { x: number; y: number }; to: { x: number; y: number } }>;
    }>;

    return detected.map(i => ({
      point: new Vector2(i.point.x, i.point.y),
      segments: i.segments.map(s => ({
        from: new Vector2(s.from.x, s.from.y),
        to: new Vector2(s.to.x, s.to.y),
      })),
    }));
  }

  /**
   * Remove dangling edges from graph
   */
  private deleteDanglingNodes(n: Node, qt: Quadtree<Node>): void {
    if (n.neighbors.size === 1) {
      qt.remove(n);
      for (const neighbor of n.neighbors) {
        neighbor.neighbors.delete(n);
        this.deleteDanglingNodes(neighbor, qt);
      }
    }
  }

  /**
   * Get nodes along a segment, ordered by position
   */
  private getNodesAlongSegment(
    segment: Segment,
    qt: Quadtree<Node>,
    radius: number,
    step: number,
  ): Node[] {
    const foundNodes: Node[] = [];
    const nodesAlongSegment: Node[] = [];

    const start = segment.from.clone();
    const end = segment.to.clone();

    const differenceVector = end.clone().sub(start);
    step = Math.min(step, differenceVector.length() / 2);
    const steps = Math.ceil(differenceVector.length() / step);

    for (let i = 0; i <= steps; i++) {
      const currentPoint = start.clone().add(differenceVector.clone().multiplyScalar(i / steps));

      let nodesToAdd: Node[] = [];
      let closestNode = qt.find(currentPoint.x, currentPoint.y, radius + step / 2);

      while (closestNode) {
        qt.remove(closestNode);
        foundNodes.push(closestNode);

        let nodeOnSegment = false;
        for (const s of closestNode.segments) {
          if (this.fuzzySegmentsEqual(s, segment)) {
            nodeOnSegment = true;
            break;
          }
        }

        if (nodeOnSegment) {
          nodesToAdd.push(closestNode);
        }

        closestNode = qt.find(currentPoint.x, currentPoint.y, radius + step / 2);
      }

      nodesToAdd.sort(
        (a, b) =>
          this.dotProductToSegment(a, start, differenceVector) -
          this.dotProductToSegment(b, start, differenceVector),
      );
      nodesAlongSegment.push(...nodesToAdd);
    }

    // Re-add found nodes
    for (const n of foundNodes) {
      qt.add(n);
    }

    return nodesAlongSegment;
  }

  private fuzzySegmentsEqual(s1: Segment, s2: Segment, tolerance = 0.0001): boolean {
    return (
      Math.abs(s1.from.x - s2.from.x) < tolerance &&
      Math.abs(s1.from.y - s2.from.y) < tolerance &&
      Math.abs(s1.to.x - s2.to.x) < tolerance &&
      Math.abs(s1.to.y - s2.to.y) < tolerance
    );
  }

  private dotProductToSegment(node: Node, start: Vector2, differenceVector: Vector2): number {
    return differenceVector.dot(node.value.clone().sub(start));
  }

  private fuzzyAddToQuadtree(qt: Quadtree<Node>, node: Node, radius: number): void {
    const existingNode = qt.find(node.value.x, node.value.y, radius);
    if (!existingNode) {
      qt.add(node);
    } else {
      for (const neighbor of node.neighbors) existingNode.addNeighbor(neighbor);
      for (const segment of node.segments) existingNode.addSegment(segment);
    }
  }

  private streamlinesToSegments(streamlines: Vector2[][]): Segment[] {
    const out: Segment[] = [];
    for (const s of streamlines) {
      for (let i = 0; i < s.length - 1; i++) {
        out.push(this.vectorsToSegment(s[i], s[i + 1]));
      }
    }
    return out;
  }

  private vectorsToSegment(v1: Vector2, v2: Vector2): Segment {
    return { from: v1, to: v2 };
  }
}