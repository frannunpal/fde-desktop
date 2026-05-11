/**
 * Streamlines - Road generation through tensor field integration
 *
 * Traces streamlines through the tensor field to create road networks.
 * Uses the algorithm from "Interactive Procedural Street Modeling".
 *
 * @see MapGenerator/src/ts/impl/streamlines.ts
 * @see ACTION_PLAN.md - Fase 3
 */

import simplify from 'simplify-js';
import { Vector2 } from 'three';
import { GridStorage } from './GridStorage';
import { FieldIntegrator } from './Integrator';

/**
 * Parameters for streamline generation
 */
export interface StreamlineParams {
  /** Streamline seed separating distance */
  dsep: number;
  /** Streamline integration separating distance */
  dtest: number;
  /** Step size for integration */
  dstep: number;
  /** How far to look to join circles */
  dcirclejoin: number;
  /** How far to look ahead to join up dangling */
  dlookahead: number;
  /** Angle to join roads in radians */
  joinangle: number;
  /** Path integration iteration limit */
  pathIterations: number;
  /** Max failed seed attempts */
  seedTries: number;
  /** Simplification tolerance */
  simplifyTolerance: number;
  /** Chance of early collision 0-1 */
  collideEarly: number;
}

/**
 * Integration state for a streamline
 */
interface StreamlineIntegration {
  seed: Vector2;
  originalDir: Vector2;
  streamline: Vector2[];
  previousDirection: Vector2;
  previousPoint: Vector2;
  valid: boolean;
}

/**
 * Streamline generator for road network creation
 *
 * Uses world-space coordinates
 */
export class StreamlineGenerator {
  protected readonly SEED_AT_ENDPOINTS = false;
  protected readonly NEAR_EDGE = 3;

  protected majorGrid: GridStorage;
  protected minorGrid: GridStorage;
  protected paramsSq!: StreamlineParams;

  /** Random number generator - defaults to Math.random */
  protected random: () => number;

  /** Samples to skip when checking self-collision */
  protected nStreamlineStep: number;
  /** Samples to ignore backwards when checking self-collision */
  protected nStreamlineLookBack: number;
  protected dcollideselfSq: number;

  protected candidateSeedsMajor: Vector2[] = [];
  protected candidateSeedsMinor: Vector2[] = [];

  protected streamlinesDone = true;
  protected resolve: () => void = () => {};
  protected lastStreamlineMajor = true;

  public allStreamlines: Vector2[][] = [];
  public streamlinesMajor: Vector2[][] = [];
  public streamlinesMinor: Vector2[][] = [];
  public allStreamlinesSimple: Vector2[][] = [];

  /**
   * Create a streamline generator
   * @param integrator Field integrator (RK4 recommended)
   * @param origin World origin
   * @param worldDimensions World dimensions
   * @param params Streamline parameters
   * @param random PRNG function (defaults to Math.random for backwards compatibility)
   */
  protected integrator: FieldIntegrator;
  protected origin: Vector2;
  protected worldDimensions: Vector2;
  protected params: StreamlineParams;

  constructor(
    integrator: FieldIntegrator,
    origin: Vector2,
    worldDimensions: Vector2,
    params: StreamlineParams,
    random?: () => number,
  ) {
    this.integrator = integrator;
    this.origin = origin;
    this.worldDimensions = worldDimensions;
    this.params = params;
    this.random = random ?? Math.random;

    // Enforce test < sep
    params.dtest = Math.min(params.dtest, params.dsep);

    // Needs to be less than circlejoin
    this.dcollideselfSq = (params.dcirclejoin / 2) ** 2;
    this.nStreamlineStep = Math.floor(params.dcirclejoin / params.dstep);
    this.nStreamlineLookBack = 2 * this.nStreamlineStep;

    this.majorGrid = new GridStorage(worldDimensions, origin, params.dsep);
    this.minorGrid = new GridStorage(worldDimensions, origin, params.dsep);

    this.setParamsSq();
  }

  /**
   * Clear all streamlines
   */
  clearStreamlines(): void {
    this.allStreamlinesSimple = [];
    this.streamlinesMajor = [];
    this.streamlinesMinor = [];
    this.allStreamlines = [];
  }

  /**
   * Join dangling streamlines to nearby roads
   */
  joinDanglingStreamlines(): void {
    for (const major of [true, false]) {
      for (const streamline of this.streamlines(major)) {
        // Ignore circles
        if (streamline[0].equals(streamline[streamline.length - 1])) {
          continue;
        }

        const newStart = this.getBestNextPoint(streamline[0], streamline[4], streamline);
        if (newStart !== null) {
          for (const p of this.pointsBetween(streamline[0], newStart, this.params.dstep)) {
            streamline.unshift(p);
            this.grid(major).addSample(p);
          }
        }

        const newEnd = this.getBestNextPoint(
          streamline[streamline.length - 1],
          streamline[streamline.length - 4],
          streamline,
        );
        if (newEnd !== null) {
          for (const p of this.pointsBetween(
            streamline[streamline.length - 1],
            newEnd,
            this.params.dstep,
          )) {
            streamline.push(p);
            this.grid(major).addSample(p);
          }
        }
      }
    }

    // Reset simplified streamlines
    this.allStreamlinesSimple = [];
    for (const s of this.allStreamlines) {
      this.allStreamlinesSimple.push(this.simplifyStreamline(s));
    }
  }

  /**
   * Returns array of points from v1 to v2 separated by at most dstep
   */
  protected pointsBetween(v1: Vector2, v2: Vector2, dstep: number): Vector2[] {
    const d = v1.distanceTo(v2);
    const nPoints = Math.floor(d / dstep);
    if (nPoints === 0) return [];

    const stepVector = v2.clone().sub(v1);
    const out: Vector2[] = [];

    for (let i = 1; i <= nPoints; i++) {
      const next = v1.clone().add(stepVector.clone().multiplyScalar(i / nPoints));
      if (this.integrator.integrate(next, true).lengthSq() > 0.001) {
        out.push(next);
      } else {
        break;
      }
    }
    return out;
  }

  /**
   * Gets next best point to join streamline
   */
  protected getBestNextPoint(
    point: Vector2,
    previousPoint: Vector2,
    _streamline: Vector2[],
  ): Vector2 | null {
    const nearbyPoints = this.majorGrid.getNearbyPoints(point, this.params.dlookahead);
    nearbyPoints.push(...this.minorGrid.getNearbyPoints(point, this.params.dlookahead));

    const direction = point.clone().sub(previousPoint);

    let closestSample: Vector2 | null = null;
    let closestDistance = Infinity;

    for (const sample of nearbyPoints) {
      if (sample.equals(point) || sample.equals(previousPoint)) continue;

      const differenceVector = sample.clone().sub(point);
      if (differenceVector.dot(direction) < 0) continue;

      const distanceToSample = point.distanceToSquared(sample);
      if (distanceToSample < 2 * this.paramsSq.dstep) {
        closestSample = sample;
        break;
      }

      const angleBetween = Math.abs(
        Math.atan2(direction.y, direction.x) - Math.atan2(differenceVector.y, differenceVector.x),
      );

      if (angleBetween < this.params.joinangle && distanceToSample < closestDistance) {
        closestDistance = distanceToSample;
        closestSample = sample;
      }
    }

    if (closestSample !== null) {
      closestSample = closestSample
        .clone()
        .add(direction.clone().setLength(this.params.simplifyTolerance * 4));
    }

    return closestSample;
  }

  /**
   * Add existing streamlines from another generator
   */
  addExistingStreamlines(s: StreamlineGenerator): void {
    this.majorGrid.addAll(s.majorGrid);
    this.minorGrid.addAll(s.minorGrid);
  }

  /**
   * Set grids from another generator
   */
  setGrid(s: StreamlineGenerator): void {
    this.majorGrid = s.majorGrid;
    this.minorGrid = s.minorGrid;
  }

  /**
   * Update for animation loop
   */
  update(): boolean {
    if (!this.streamlinesDone) {
      this.lastStreamlineMajor = !this.lastStreamlineMajor;
      if (!this.createStreamline(this.lastStreamlineMajor)) {
        this.streamlinesDone = true;
        this.resolve();
      }
      return true;
    }
    return false;
  }

  /**
   * Create all streamlines with chunking to keep UI responsive
   */
  async createAllStreamlines(animate = false): Promise<void> {
    return new Promise<void>(resolve => {
      this.resolve = resolve;
      this.streamlinesDone = false;

      if (!animate) {
        this.createNextStreamlineChunk(true, 0).then(() => {
          this.joinDanglingStreamlines();
          resolve();
        });
      }
    });
  }

  /**
   * Create streamlines in chunks with yields
   */
  private async createNextStreamlineChunk(major: boolean, count: number): Promise<void> {
    const MAX_PER_TICK = 10;

    for (let i = 0; i < MAX_PER_TICK; i++) {
      if (!this.createStreamline(major)) {
        if (major) {
          return this.createNextStreamlineChunk(false, 0);
        }
        return;
      }
      major = !major;
    }

    if (count < 1000) {
      await new Promise(r => setTimeout(r, 0));
      return this.createNextStreamlineChunk(major, count + MAX_PER_TICK);
    }
  }

  /**
   * Simplify a streamline using simplify-js
   */
  protected simplifyStreamline(streamline: Vector2[]): Vector2[] {
    const points = streamline.map(v => ({ x: v.x, y: v.y }));
    const simplified = simplify(points, this.params.simplifyTolerance);
    return simplified.map(p => new Vector2(p.x, p.y));
  }

  /**
   * Find seed and create a streamline
   */
  protected createStreamline(major: boolean): boolean {
    const seed = this.getSeed(major);
    if (seed === null) return false;

    const streamline = this.integrateStreamline(seed, major);
    if (this.validStreamline(streamline)) {
      this.grid(major).addPolyline(streamline);
      this.streamlines(major).push(streamline);
      this.allStreamlines.push(streamline);
      this.allStreamlinesSimple.push(this.simplifyStreamline(streamline));

      // Add candidate seeds
      if (!streamline[0].equals(streamline[streamline.length - 1])) {
        this.candidateSeeds(!major).push(streamline[0]);
        this.candidateSeeds(!major).push(streamline[streamline.length - 1]);
      }
    }

    return true;
  }

  protected validStreamline(s: Vector2[]): boolean {
    return s.length > 5;
  }

  protected setParamsSq(): void {
    this.paramsSq = { ...this.params };
    const record = this.paramsSq as unknown as Record<string, number>;
    for (const p in this.paramsSq) {
      if (typeof this.paramsSq[p as keyof StreamlineParams] === 'number') {
        record[p] **= 2;
      }
    }
  }

  protected samplePoint(): Vector2 {
    return new Vector2(
      this.random() * this.worldDimensions.x + this.origin.x,
      this.random() * this.worldDimensions.y + this.origin.y,
    );
  }

  /**
   * Tries candidate seeds first, then samples randomly
   */
  protected getSeed(major: boolean): Vector2 | null {
    // Candidate seeds first
    if (this.SEED_AT_ENDPOINTS && this.candidateSeeds(major).length > 0) {
      while (this.candidateSeeds(major).length > 0) {
        const seed = this.candidateSeeds(major).pop()!;
        if (this.isValidSample(major, seed, this.paramsSq.dsep)) {
          return seed;
        }
      }
    }

    let seed = this.samplePoint();
    let i = 0;
    while (!this.isValidSample(major, seed, this.paramsSq.dsep)) {
      if (i >= this.params.seedTries) return null;
      seed = this.samplePoint();
      i++;
    }

    return seed;
  }

  protected isValidSample(major: boolean, point: Vector2, dSq: number, bothGrids = false): boolean {
    let gridValid = this.grid(major).isValidSample(point, dSq);
    if (bothGrids) {
      gridValid = gridValid && this.grid(!major).isValidSample(point, dSq);
    }
    return this.integrator.onLand(point) && gridValid;
  }

  protected candidateSeeds(major: boolean): Vector2[] {
    return major ? this.candidateSeedsMajor : this.candidateSeedsMinor;
  }

  protected streamlines(major: boolean): Vector2[][] {
    return major ? this.streamlinesMajor : this.streamlinesMinor;
  }

  protected grid(major: boolean): GridStorage {
    return major ? this.majorGrid : this.minorGrid;
  }

  protected pointInBounds(v: Vector2): boolean {
    return (
      v.x >= this.origin.x &&
      v.y >= this.origin.y &&
      v.x < this.worldDimensions.x + this.origin.x &&
      v.y < this.worldDimensions.y + this.origin.y
    );
  }

  /**
   * Check if streamline has turned > 180 degrees
   */
  protected streamlineTurned(
    seed: Vector2,
    originalDir: Vector2,
    point: Vector2,
    direction: Vector2,
  ): boolean {
    if (originalDir.dot(direction) < 0) {
      const perpendicularVector = new Vector2(originalDir.y, -originalDir.x);
      const isLeft = point.clone().sub(seed).dot(perpendicularVector) < 0;
      const directionUp = direction.dot(perpendicularVector) > 0;
      return isLeft === directionUp;
    }
    return false;
  }

  /**
   * One step of streamline integration
   */
  protected streamlineIntegrationStep(
    params: StreamlineIntegration,
    major: boolean,
    collideBoth: boolean,
  ): void {
    if (params.valid) {
      params.streamline.push(params.previousPoint);
      const nextDirection = this.integrator.integrate(params.previousPoint, major);

      if (nextDirection.lengthSq() < 0.01) {
        params.valid = false;
        return;
      }

      if (nextDirection.dot(params.previousDirection) < 0) {
        nextDirection.negate();
      }

      const nextPoint = params.previousPoint.clone().add(nextDirection);

      if (
        this.pointInBounds(nextPoint) &&
        this.isValidSample(major, nextPoint, this.paramsSq.dtest, collideBoth) &&
        !this.streamlineTurned(params.seed, params.originalDir, nextPoint, nextDirection)
      ) {
        params.previousPoint = nextPoint;
        params.previousDirection = nextDirection;
      } else {
        params.streamline.push(nextPoint);
        params.valid = false;
      }
    }
  }

  /**
   * Integrate streamline in both directions simultaneously
   */
  protected integrateStreamline(seed: Vector2, major: boolean): Vector2[] {
    let count = 0;
    let pointsEscaped = false;

    const collideBoth = this.random() < this.params.collideEarly;

    const d = this.integrator.integrate(seed, major);

    const forwardParams: StreamlineIntegration = {
      seed,
      originalDir: d.clone(),
      streamline: [seed],
      previousDirection: d.clone(),
      previousPoint: seed.clone().add(d),
      valid: true,
    };

    forwardParams.valid = this.pointInBounds(forwardParams.previousPoint);

    const negD = d.clone().negate();
    const backwardParams: StreamlineIntegration = {
      seed,
      originalDir: negD.clone(),
      streamline: [],
      previousDirection: negD.clone(),
      previousPoint: seed.clone().add(negD),
      valid: true,
    };

    backwardParams.valid = this.pointInBounds(backwardParams.previousPoint);

    while (count < this.params.pathIterations && (forwardParams.valid || backwardParams.valid)) {
      this.streamlineIntegrationStep(forwardParams, major, collideBoth);
      this.streamlineIntegrationStep(backwardParams, major, collideBoth);

      const sqDistanceBetweenPoints = forwardParams.previousPoint.distanceToSquared(
        backwardParams.previousPoint,
      );

      if (!pointsEscaped && sqDistanceBetweenPoints > this.paramsSq.dcirclejoin) {
        pointsEscaped = true;
      }

      if (pointsEscaped && sqDistanceBetweenPoints <= this.paramsSq.dcirclejoin) {
        forwardParams.streamline.push(forwardParams.previousPoint);
        forwardParams.streamline.push(backwardParams.previousPoint);
        backwardParams.streamline.push(backwardParams.previousPoint);
        break;
      }

      count++;
    }

    backwardParams.streamline.reverse();
    backwardParams.streamline.push(...forwardParams.streamline);
    return backwardParams.streamline;
  }
}
