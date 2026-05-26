/**
 * BuildingGeometryGenerator — Procedural multi-section building geometry.
 *
 * Inspired by the Shadertoy CityBlock() signed-distance approach, this generator
 * produces a list of DetailedBuildingPart[] from a building footprint + seed,
 * adding setbacks, roof details, and variety via deterministic hashing.
 *
 * Each building receives a single seed derived from its position (centroid) +
 * the city seed + the regional profile id. The same seed → same building every time.
 *
 * @see 2026-05-25-procedural-building-detailing-desde-shader
 */

import { Vector2 } from 'three';
import { SeededRandom } from '../../Application/UseCases/SeededRandom';

// ── Types ────────────────────────────────────────────────────────────────────

export type BuildingPartType =
  | 'main'        // Main extruded body (from footprint)
  | 'setback'     // Stepped-back section on top
  | 'cylinder'    // Cylindrical top section
  | 'dome';       // Hemispherical dome roof

/**
 * A single structural part of a procedurally detailed building.
 * All positions are in the building's local XY (pre-rotation) coordinate space:
 *   - XY = footprint plane
 *   - Z = height (ExtrudeGeometry depth)
 *
 * This matches the coordinate convention of buildMergedBuildingGeometry
 * and convertToThreeScene (rotation.x = -PI/2 parent group).
 */
export interface DetailedBuildingPart {
  /** Type of section */
  type: BuildingPartType;
  /** Center X (relative to building centroid) */
  cx: number;
  /** Center Y (relative to building centroid) */
  cy: number;
  /** Height offset from ground */
  heightOffset: number;
  /** Width (X axis) */
  width: number;
  /** Height of this section (Z axis — ExtrudeGeometry depth direction) */
  height: number;
  /** Depth (Y axis) */
  depth: number;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function getBounds(polygon: Vector2[]): Bounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const v of polygon) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }
  return { minX, maxX, minY, maxY };
}

// ── Generator ────────────────────────────────────────────────────────────────

/**
 * Options for tuning the procedural detail generation.
 */
export interface BuildingGeometryOptions {
  /** Minimum setback count (default 0) */
  minSetbacks?: number;
  /** Maximum setback count (default 3) */
  maxSetbacks?: number;
  /** Probability of an elevator shaft on the roof (default 0.3) */
  shaftProbability?: number;
  /** Base floor height for discrete-floor mode (default — continuous) */
  floorHeight?: number;
}

const DEFAULT_OPTIONS: Required<BuildingGeometryOptions> = {
  minSetbacks: 0,
  maxSetbacks: 3,
  shaftProbability: 0.3,
  floorHeight: 0,
};

/**
 * Generate procedural multi-section building parts from a footprint + seed.
 *
 * Determinism:
 *   - Same footprint + seed → identical parts every time
 *   - Randomness comes from `seed` only (a hash of position + city seed + profile)
 */
export function generateBuildingParts(
  footprint: Vector2[],
  totalHeight: number,
  seed: number,
  options?: BuildingGeometryOptions,
): DetailedBuildingPart[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const rng = new SeededRandom(seed);
  const parts: DetailedBuildingPart[] = [];

  // Guard: degenerate footprint
  if (!footprint || footprint.length < 3 || totalHeight <= 0) {
    // Fall back to a single main body at minimum height
    const bounds = footprint && footprint.length >= 3 ? getBounds(footprint) : { minX: -5, maxX: 5, minY: -5, maxY: 5 };
    const w = bounds.maxX - bounds.minX;
    const d = bounds.maxY - bounds.minY;
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    parts.push({
      type: 'main',
      cx,
      cy,
      heightOffset: Math.max(1, totalHeight) / 2,
      width: Math.max(1, w),
      height: Math.max(1, totalHeight),
      depth: Math.max(1, d),
    });
    return parts;
  }

  const bounds = getBounds(footprint);
  const baseWidth = bounds.maxX - bounds.minX;
  const baseDepth = bounds.maxY - bounds.minY;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const height = Math.max(1, totalHeight);

  // ── 1. Main body ──────────────────────────────────────────────────────────
  parts.push({
    type: 'main',
    cx,
    cy,
    heightOffset: height / 2,
    width: baseWidth,
    height,
    depth: baseDepth,
  });

  // ── 2. Setbacks (stepped sections) ────────────────────────────────────────
  const numSetbacks = rng.nextInt(opts.minSetbacks, opts.maxSetbacks + 1);

  let currentHeight = height;
  let currentWidth = baseWidth;
  let currentDepth = baseDepth;

  for (let i = 0; i < numSetbacks; i++) {
    const sHeight = height * rng.nextFloat(0.08, 0.2);
    const scale = rng.nextFloat(0.55, 0.8);
    const sw = Math.max(2, currentWidth * scale);
    const sd = Math.max(2, currentDepth * scale);

    parts.push({
      type: 'setback',
      cx,
      cy,
      heightOffset: currentHeight + sHeight / 2,
      width: sw,
      height: sHeight,
      depth: sd,
    });

    currentHeight += sHeight;
    currentWidth = sw;
    currentDepth = sd;
  }

  // ── 3. Roof details ──────────────────────────────────────────────────────
  const roofRoll = rng.next();

  if (roofRoll < 0.04) {
    // Dome (≈4% chance)
    const domeRadius = Math.min(currentWidth, currentDepth) * 0.35;
    parts.push({
      type: 'dome',
      cx,
      cy,
      heightOffset: currentHeight,
      width: domeRadius * 2,
      height: domeRadius,
      depth: domeRadius * 2,
    });
    currentHeight += domeRadius * 0.5;
  } else if (roofRoll < 0.34) {
    // Cylindrical top (≈30% chance)
    const cylRadius = Math.min(currentWidth, currentDepth) * rng.nextFloat(0.3, 0.45);
    const cylHeight = height * rng.nextFloat(0.04, 0.12);
    parts.push({
      type: 'cylinder',
      cx,
      cy,
      heightOffset: currentHeight + cylHeight / 2,
      width: cylRadius * 2,
      height: cylHeight,
      depth: cylRadius * 2,
    });
    currentHeight += cylHeight;
  }

  return parts;
}

/**
 * Compute a deterministic seed for a building from its centroid + city seed + profile.
 *
 * This ensures:
 *   - Same city seed → matching building across sessions
 *   - Same building in different profiles → different results
 *   - Two buildings at different positions → different results
 */
export function hashBuildingSeed(
  centroidX: number,
  centroidY: number,
  citySeed: number,
  profileId: string,
): number {
  // Simple hash combine: multiply by large primes and XOR
  const h1 = Math.round(centroidX * 1000) * 73856093;
  const h2 = Math.round(centroidY * 1000) * 19349663;
  const h3 = citySeed * 83492791;
  const h4 = murmurHashStr(profileId);
  return ((h1 ^ h2 ^ h3 ^ h4) >>> 0) % 2147483647;
}

function murmurHashStr(str: string): number {
  let h = 0xdeadbeef;
  for (let i = 0; i < str.length; i++) {
    let k = str.charCodeAt(i);
    k = (k * 0xcc9e2d51) >>> 0;
    k = (k << 15) | (k >>> 17);
    k = (k * 0x1b873593) >>> 0;
    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = (h * 5 + 0xe6546b64) >>> 0;
  }
  h ^= str.length;
  h ^= h >>> 16;
  h = (h * 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = (h * 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}
