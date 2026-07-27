/**
 * WaterGenerator - Coastline and river generation
 *
 * Extends StreamlineGenerator to create water features.
 * Uses noise for natural-looking coastlines.
 *
 * @see MapGenerator/src/ts/impl/water_generator.ts
 * @see ACTION_PLAN.md - Fase 5
 */

import { Vector2 } from 'three';
import { StreamlineGenerator, type StreamlineParams } from './Streamlines';
import { PolygonUtil } from './PolygonUtil';
import type { TensorField } from './TensorField';
import type { FieldIntegrator } from './Integrator';

/**
 * Noise parameters for water generation
 */
export interface NoiseStreamlineParams {
  /** Enable noise distortion */
  noiseEnabled: boolean;
  /** Noise scale */
  noiseSize: number;
  /** Max noise angle (degrees) */
  noiseAngle: number;
}

/**
 * Water generation parameters
 */
export interface WaterParams extends StreamlineParams {
  /** Coast noise settings */
  coastNoise: NoiseStreamlineParams;
  /** River noise settings */
  riverNoise: NoiseStreamlineParams;
  /** River bank size */
  riverBankSize: number;
  /** River main size */
  riverSize: number;
}

/**
 * Generates coastline and river features
 */
export class WaterGenerator extends StreamlineGenerator {
  private readonly TRIES = 100;
  private coastlineMajor = true;
  private _coastline: Vector2[] = [];
  private _seaPolygon: Vector2[] = [];
  private _riverPolygon: Vector2[] = [];
  private _riverSecondaryRoad: Vector2[] = [];

  protected override params: WaterParams;
  private tensorField: TensorField;
  constructor(
    integrator: FieldIntegrator,
    origin: Vector2,
    worldDimensions: Vector2,
    params: WaterParams,
    tensorField: TensorField,
    random?: () => number,
  ) {
    super(integrator, origin, worldDimensions, params, random);
    this.params = params;
    this.tensorField = tensorField;
  }

  get coastline(): Vector2[] {
    return this._coastline;
  }

  get seaPolygon(): Vector2[] {
    return this._seaPolygon;
  }

  get riverPolygon(): Vector2[] {
    return this._riverPolygon;
  }

  get riverSecondaryRoad(): Vector2[] {
    return this._riverSecondaryRoad;
  }

  /**
   * Create coastline with optional noise
   */
  createCoast(): void {
    let coastStreamline: Vector2[] = [];
    let major: boolean;

    if (this.params.coastNoise.noiseEnabled) {
      this.tensorField.enableGlobalNoise(
        this.params.coastNoise.noiseAngle,
        this.params.coastNoise.noiseSize,
      );
    }

    for (let i = 0; i < this.TRIES; i++) {
      major = this.random() < 0.5;
      const seed = this.getSeed(major);
      if (!seed) continue;

      coastStreamline = this.extendStreamline(this.integrateStreamline(seed, major));

      if (this.reachesEdges(coastStreamline)) {
        this.coastlineMajor = major;
        break;
      }
    }

    this.tensorField.disableGlobalNoise();

    // Guard: only proceed if we have valid coastline
    if (coastStreamline.length < 2) {
      this._coastline = [];
      this._seaPolygon = [];
      return;
    }

    this._coastline = coastStreamline;

    // Simplify and create sea polygon
    const road = this.simplifyStreamline(coastStreamline);

    // Guard: simplified road must have at least 2 points
    if (road.length < 2) {
      this._seaPolygon = [];
      this.allStreamlinesSimple.push(road);
      this.tensorField.sea = [];
      return;
    }

    this._seaPolygon = this.getSeaPolygon(road);
    this.allStreamlinesSimple.push(road);
    this.tensorField.sea = this._seaPolygon;

    // Add to grids
    const complex = this.complexifyStreamline(road);
    this.grid(this.coastlineMajor).addPolyline(complex);
    this.streamlines(this.coastlineMajor).push(complex);
    this.allStreamlines.push(complex);
  }

  /**
   * Create river through the city
   */
  createRiver(): void {
    let riverStreamline: Vector2[] = [];

    // Ignore sea when integrating for river
    const oldSea = this.tensorField.sea;
    this.tensorField.sea = [];

    if (this.params.riverNoise.noiseEnabled) {
      this.tensorField.enableGlobalNoise(
        this.params.riverNoise.noiseAngle,
        this.params.riverNoise.noiseSize,
      );
    }

    for (let i = 0; i < this.TRIES; i++) {
      const seed = this.getSeed(!this.coastlineMajor);
      if (!seed) continue;

      riverStreamline = this.extendStreamline(this.integrateStreamline(seed, !this.coastlineMajor));

      if (this.reachesEdges(riverStreamline)) {
        break;
      }
    }

    this.tensorField.sea = oldSea;
    this.tensorField.disableGlobalNoise();

    if (riverStreamline.length === 0) return;

    // Create river polygon and roads
    const expandedNoisy = this.complexifyStreamline(
      PolygonUtil.resizeGeometry(riverStreamline, this.params.riverSize, false),
    );

    this._riverPolygon = PolygonUtil.resizeGeometry(
      riverStreamline,
      this.params.riverSize - this.params.riverBankSize,
      false,
    );

    // Make sure riverPolygon[0] is off screen
    const firstOffScreen = expandedNoisy.findIndex(v => this.vectorOffScreen(v));
    if (firstOffScreen > 0) {
      for (let i = 0; i < firstOffScreen; i++) {
        expandedNoisy.push(expandedNoisy.shift()!);
      }
    }

    // Create river roads
    const riverSplitPoly = this.getSeaPolygon(riverStreamline);

    const road1 = expandedNoisy.filter(
      v =>
        !PolygonUtil.insidePolygon(v, this._seaPolygon) &&
        !this.vectorOffScreen(v) &&
        PolygonUtil.insidePolygon(v, riverSplitPoly),
    );

    const road2 = expandedNoisy.filter(
      v =>
        !PolygonUtil.insidePolygon(v, this._seaPolygon) &&
        !this.vectorOffScreen(v) &&
        !PolygonUtil.insidePolygon(v, riverSplitPoly),
    );

    if (road1.length === 0 || road2.length === 0) return;

    const road1Simple = this.simplifyStreamline(road1);
    const road2Simple = this.simplifyStreamline(road2);

    // Align roads
    if (
      road1[0].distanceToSquared(road2[0]) < road1[0].distanceToSquared(road2[road2.length - 1])
    ) {
      road2Simple.reverse();
    }

    this.tensorField.river = road1Simple.concat(road2Simple);

    // Add to streamlines
    this.allStreamlinesSimple.push(road1Simple);
    this._riverSecondaryRoad = road2Simple;

    const minorMajor = !this.coastlineMajor;
    this.grid(minorMajor).addPolyline(road1);
    this.grid(minorMajor).addPolyline(road2);
    this.streamlines(minorMajor).push(road1);
    this.streamlines(minorMajor).push(road2);
    this.allStreamlines.push(road1);
    this.allStreamlines.push(road2);
  }

  /**
   * Get sea polygon from polyline intersection
   */
  private getSeaPolygon(polyline: Vector2[]): Vector2[] {
    return PolygonUtil.lineRectanglePolygonIntersection(
      this.origin,
      this.worldDimensions,
      polyline,
    );
  }

  /**
   * Insert samples until separated by dstep
   */
  private complexifyStreamline(s: Vector2[]): Vector2[] {
    // Strip NaN / Infinity vertices that sneak in from generation edge cases.
    // Doing this at the caller level keeps the recursive function lean and
    // avoids propagating corrupt coordinates downstream.
    const clean: Vector2[] = [];
    for (const v of s) {
      if (isFinite(v.x) && isFinite(v.y)) clean.push(v);
    }
    if (clean.length < 2) return [];

    const out: Vector2[] = [];
    for (let i = 0; i < clean.length - 1; i++) {
      out.push(...this.complexifyStreamlineRecursive(clean[i], clean[i + 1]));
    }
    return out;
  }

  private complexifyStreamlineRecursive(v1: Vector2, v2: Vector2): Vector2[] {
    // Guard: abort recursion on non-finite coordinates (prevents infinite loop
    // when NaN/Infinity from generation pipeline reaches here).
    // Return empty so the caller (complexifyStreamline) simply skips this segment.
    if (!isFinite(v1.x) || !isFinite(v1.y) || !isFinite(v2.x) || !isFinite(v2.y)) {
      return [];
    }

    const paramsSq = this.params.dstep ** 2;
    if (v1.distanceToSquared(v2) <= paramsSq) {
      return [v1, v2];
    }

    const halfway = v1.clone().lerp(v2, 0.5);
    // Safety: floating-point saturation — if lerp can't move us, stop
    if (halfway.equals(v1) || halfway.equals(v2)) {
      return [v1, v2];
    }

    const complex = this.complexifyStreamlineRecursive(v1, halfway);
    complex.push(...this.complexifyStreamlineRecursive(halfway, v2));
    return complex;
  }

  /**
   * Extend streamline beyond edges.
   * Guards against zero-length direction vectors (identical consecutive points)
   * which would cause setLength() to produce NaN.
   */
  private extendStreamline(streamline: Vector2[]): Vector2[] {
    if (streamline.length < 2) return [];

    const extendAmount = this.params.dstep * 5;

    // Extend start: find first pair of distinct points for direction
    const startDir = streamline[0].clone().sub(streamline[1]);
    if (startDir.lengthSq() > 0) {
      streamline.unshift(streamline[0].clone().add(startDir.setLength(extendAmount)));
    }

    // Extend end: find last pair of distinct points for direction
    const last = streamline[streamline.length - 1];
    const secondLast = streamline[streamline.length - 2];
    const endDir = last.clone().sub(secondLast);
    if (endDir.lengthSq() > 0) {
      streamline.push(last.clone().add(endDir.setLength(extendAmount)));
    }

    return streamline;
  }

  /**
   * Check if streamline reaches screen edges
   */
  private reachesEdges(streamline: Vector2[]): boolean {
    return (
      streamline.length > 0 &&
      this.vectorOffScreen(streamline[0]) &&
      this.vectorOffScreen(streamline[streamline.length - 1])
    );
  }

  /**
   * Check if vector is off screen
   */
  private vectorOffScreen(v: Vector2): boolean {
    const toOrigin = v.clone().sub(this.origin);
    return (
      toOrigin.x <= 0 ||
      toOrigin.y <= 0 ||
      toOrigin.x >= this.worldDimensions.x ||
      toOrigin.y >= this.worldDimensions.y
    );
  }
}
