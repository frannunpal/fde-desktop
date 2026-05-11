/**
 * PolygonFinder - Find city blocks from graph
 *
 * Walks the graph to find closed polygons (city blocks),
 * then shrinks and subdivides them into building lots.
 *
 * @see MapGenerator/src/ts/impl/polygon_finder.ts
 * @see ACTION_PLAN.md - Fase 4
 */

import { Vector2 } from 'three';
import { type Node } from './Graph';
import { PolygonUtil } from './PolygonUtil';
import type { TensorField } from './TensorField';

/**
 * Parameters for polygon finding
 */
export interface PolygonParams {
  /** Maximum polygon length (nodes) */
  maxLength: number;
  /** Minimum lot area */
  minArea: number;
  /** Spacing to shrink from roads */
  shrinkSpacing: number;
  /** Chance to skip subdivision */
  chanceNoDivide: number;
  /** Maximum subdivision depth (prevents excessive memory usage) */
  maxDivisions: number;
}

/**
 * Finds building lots from road network graph
 */
export class PolygonFinder {
  private _polygons: Vector2[][] = [];
  private _shrunkPolygons: Vector2[][] = [];
  private _dividedPolygons: Vector2[][] = [];

  private toShrink: Vector2[][] = [];
  private resolveShrink: () => void = () => {};
  private toDivide: Vector2[][] = [];
  private resolveDivide: () => void = () => {};

  private nodes: Node[];
  private params: PolygonParams;
  private tensorField: TensorField;
  private random: () => number;

  constructor(
    nodes: Node[],
    params: PolygonParams,
    tensorField: TensorField,
    random?: () => number,
  ) {
    this.nodes = nodes;
    this.params = params;
    this.tensorField = tensorField;
    this.random = random ?? Math.random;
  }

  /**
   * Get polygons (divided > shrunk > raw)
   */
  get polygons(): Vector2[][] {
    if (this._dividedPolygons.length > 0) {
      return this._dividedPolygons;
    }
    if (this._shrunkPolygons.length > 0) {
      return this._shrunkPolygons;
    }
    return this._polygons;
  }

  /**
   * Reset state
   */
  reset(): void {
    this.toShrink = [];
    this.toDivide = [];
    this._polygons = [];
    this._shrunkPolygons = [];
    this._dividedPolygons = [];
  }

  /**
   * Update for animation
   */
  update(): boolean {
    let change = false;

    if (this.toShrink.length > 0) {
      const resolve = this.toShrink.length === 1;
      if (this.stepShrink(this.toShrink.pop()!)) {
        change = true;
      }
      if (resolve) this.resolveShrink();
    }

    if (this.toDivide.length > 0) {
      const resolve = this.toDivide.length === 1;
      if (this.stepDivide(this.toDivide.pop()!)) {
        change = true;
      }
      if (resolve) this.resolveDivide();
    }

    return change;
  }

  /**
   * Shrink polygons away from roads
   */
  async shrink(animate = false): Promise<void> {
    return new Promise<void>(resolve => {
      if (this._polygons.length === 0) {
        this.findPolygons();
      }

      if (animate) {
        if (this._polygons.length === 0) {
          resolve();
          return;
        }
        this.toShrink = this._polygons.slice();
        this.resolveShrink = resolve;
      } else {
        this._shrunkPolygons = [];
        for (const p of this._polygons) {
          this.stepShrink(p);
        }
        resolve();
      }
    });
  }

  private stepShrink(polygon: Vector2[]): boolean {
    const shrunk = PolygonUtil.resizeGeometry(polygon, -this.params.shrinkSpacing);
    if (shrunk.length > 0) {
      this._shrunkPolygons.push(shrunk);
      return true;
    }
    return false;
  }

  /**
   * Divide polygons into building lots
   */
  async divide(animate = false): Promise<void> {
    return new Promise<void>(resolve => {
      if (this._polygons.length === 0) {
        this.findPolygons();
      }

      let polygons = this._polygons;
      if (this._shrunkPolygons.length > 0) {
        polygons = this._shrunkPolygons;
      }

      if (animate) {
        if (polygons.length === 0) {
          resolve();
          return;
        }
        this.toDivide = polygons.slice();
        this.resolveDivide = resolve;
      } else {
        this._dividedPolygons = [];
        for (const p of polygons) {
          this.stepDivide(p);
        }
        resolve();
      }
    });
  }

  private stepDivide(polygon: Vector2[]): boolean {
    // Skip subdivision randomly
    if (this.params.chanceNoDivide > 0 && this.random() < this.params.chanceNoDivide) {
      this._dividedPolygons.push(polygon);
      return true;
    }

    const divided = PolygonUtil.subdividePolygon(
      polygon,
      this.params.minArea,
      this.random,
      this.params.maxDivisions ?? 4, // Default to 4 levels max
    );
    if (divided.length > 0) {
      this._dividedPolygons.push(...divided);
      return true;
    }
    return false;
  }

  /**
   * Find polygons by walking graph
   */
  findPolygons(): void {
    this._shrunkPolygons = [];
    this._dividedPolygons = [];
    const polygons: Vector2[][] = [];

    for (const node of this.nodes) {
      if (node.adj.length < 2) continue;

      for (const nextNode of node.adj) {
        const polygon = this.recursiveWalk([node, nextNode]);
        if (polygon !== null && polygon.length < this.params.maxLength) {
          this.removePolygonAdjacencies(polygon);
          polygons.push(polygon.map(n => n.value.clone()));
        }
      }
    }

    this._polygons = this.filterPolygonsByWater(polygons);
  }

  private filterPolygonsByWater(polygons: Vector2[][]): Vector2[][] {
    const out: Vector2[][] = [];
    for (const p of polygons) {
      const averagePoint = PolygonUtil.averagePoint(p);
      if (this.tensorField.onLand(averagePoint) && !this.tensorField.inParks(averagePoint)) {
        out.push(p);
      }
    }
    return out;
  }

  private removePolygonAdjacencies(polygon: Node[]): void {
    for (let i = 0; i < polygon.length; i++) {
      const current = polygon[i];
      const next = polygon[(i + 1) % polygon.length];

      const index = current.adj.indexOf(next);
      if (index >= 0) {
        current.adj.splice(index, 1);
      }
    }
  }

  private recursiveWalk(visited: Node[], count = 0): Node[] | null {
    if (count >= this.params.maxLength) return null;

    const nextNode = this.getRightmostNode(
      visited[visited.length - 2],
      visited[visited.length - 1],
    );
    if (nextNode === null) return null;

    const visitedIndex = visited.indexOf(nextNode);
    if (visitedIndex >= 0) {
      return visited.slice(visitedIndex);
    } else {
      visited.push(nextNode);
      return this.recursiveWalk(visited, count + 1);
    }
  }

  private getRightmostNode(nodeFrom: Node, nodeTo: Node): Node | null {
    if (nodeTo.adj.length === 0) return null;

    const backwardsDifferenceVector = nodeFrom.value.clone().sub(nodeTo.value);
    const transformAngle = Math.atan2(backwardsDifferenceVector.y, backwardsDifferenceVector.x);

    let rightmostNode: Node | null = null;
    let smallestTheta = Math.PI * 2;

    for (const nextNode of nodeTo.adj) {
      if (nextNode !== nodeFrom) {
        const nextVector = nextNode.value.clone().sub(nodeTo.value);
        let nextAngle = Math.atan2(nextVector.y, nextVector.x) - transformAngle;
        if (nextAngle < 0) {
          nextAngle += Math.PI * 2;
        }

        if (nextAngle < smallestTheta) {
          smallestTheta = nextAngle;
          rightmostNode = nextNode;
        }
      }
    }

    return rightmostNode;
  }
}
