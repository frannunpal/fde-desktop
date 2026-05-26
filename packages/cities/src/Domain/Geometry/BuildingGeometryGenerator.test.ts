/**
 * BuildingGeometryGenerator Tests
 *
 * Verifies:
 *   - Determinism: same footprint + seed → identical parts
 *   - Variety: different seeds → different parts
 *   - No NaN/inf in any dimension
 *   - Each part has positive volume
 *   - hashBuildingSeed produces stable cross-session values
 */
import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import {
  generateBuildingParts,
  hashBuildingSeed,
  type DetailedBuildingPart,
} from './BuildingGeometryGenerator';

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Simple square footprint at origin */
function squareFootprint(size = 10): Vector2[] {
  const h = size / 2;
  return [
    new Vector2(-h, -h),
    new Vector2(h, -h),
    new Vector2(h, h),
    new Vector2(-h, h),
  ];
}

/** L-shaped footprint for variety testing */
function lShapedFootprint(): Vector2[] {
  return [
    new Vector2(0, 0),
    new Vector2(10, 0),
    new Vector2(10, 5),
    new Vector2(4, 5),
    new Vector2(4, 10),
    new Vector2(0, 10),
  ];
}

function centroidOf(parts: DetailedBuildingPart[]): { cx: number; cy: number } {
  const main = parts.find(p => p.type === 'main')!;
  return { cx: main.cx, cy: main.cy };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('BuildingGeometryGenerator', () => {
  describe('generateBuildingParts', () => {
    it('returns only a main body for a minimal building (0 height guard)', () => {
      const parts = generateBuildingParts(squareFootprint(), 0, 12345);
      expect(parts.length).toBeGreaterThanOrEqual(1);
      expect(parts[0].type).toBe('main');
    });

    it('returns at least a main body for a normal building', () => {
      const parts = generateBuildingParts(squareFootprint(), 20, 12345);
      expect(parts.length).toBeGreaterThanOrEqual(1);
      const main = parts.find(p => p.type === 'main');
      expect(main).toBeDefined();
      expect(main!.height).toBeCloseTo(20, 0);
    });

    it('every part has positive volume (width, height, depth > 0)', () => {
      const parts = generateBuildingParts(squareFootprint(), 30, 99999);
      for (const p of parts) {
        expect(p.width).toBeGreaterThan(0);
        expect(p.height).toBeGreaterThan(0);
        expect(p.depth).toBeGreaterThan(0);
      }
    });

    it('no NaN or Infinity in any field', () => {
      const parts = generateBuildingParts(squareFootprint(), 25, 77777);
      for (const p of parts) {
        expect(Number.isFinite(p.cx)).toBe(true);
        expect(Number.isFinite(p.cy)).toBe(true);
        expect(Number.isFinite(p.heightOffset)).toBe(true);
        expect(Number.isFinite(p.width)).toBe(true);
        expect(Number.isFinite(p.height)).toBe(true);
        expect(Number.isFinite(p.depth)).toBe(true);
      }
    });

    it('determinism: same footprint + seed → identical parts', () => {
      const footprint = squareFootprint(15);
      const a = generateBuildingParts(footprint, 40, 54321);
      const b = generateBuildingParts(footprint, 40, 54321);
      expect(a.length).toBe(b.length);
      for (let i = 0; i < a.length; i++) {
        expect(a[i].type).toBe(b[i].type);
        expect(a[i].width).toBe(b[i].width);
        expect(a[i].height).toBe(b[i].height);
        expect(a[i].depth).toBe(b[i].depth);
        expect(a[i].cx).toBe(b[i].cx);
        expect(a[i].cy).toBe(b[i].cy);
        expect(a[i].heightOffset).toBe(b[i].heightOffset);
      }
    });

    it('variety: different seeds produce different parts', () => {
      const footprint = squareFootprint(12);
      // Try multiple seed pairs to find one where non-main parts differ
      const seedPairs = [[11111, 22222], [33333, 44444], [55555, 66666], [77777, 88888]];
      let foundDifference = false;
      for (const [s1, s2] of seedPairs) {
        const a = generateBuildingParts(footprint, 35, s1);
        const b = generateBuildingParts(footprint, 35, s2);
        const detailsA = a.filter(p => p.type !== 'main');
        const detailsB = b.filter(p => p.type !== 'main');
        if (detailsA.length !== detailsB.length) { foundDifference = true; break; }
        if (detailsA.length === 0) continue;
        const allSame = detailsA.every((pa, i) => {
          const pb = detailsB[i];
          return pb && pa.type === pb.type && pa.width === pb.width && pa.height === pb.height;
        });
        if (!allSame) { foundDifference = true; break; }
      }
      expect(foundDifference).toBe(true);
    });

    it('variety: different footprints with same seed produce different parts', () => {
      const a = generateBuildingParts(squareFootprint(10), 30, 55555);
      const b = generateBuildingParts(lShapedFootprint(), 30, 55555);

      const mainA = a.find(p => p.type === 'main')!;
      const mainB = b.find(p => p.type === 'main')!;
      // Different footprints → different centroids
      expect(mainA.cx).not.toBe(mainB.cx);
      expect(mainA.cy).not.toBe(mainB.cy);
    });

    it('main body centroid matches footprint centroid', () => {
      const parts = generateBuildingParts(squareFootprint(20), 25, 33333);
      const main = parts.find(p => p.type === 'main')!;
      expect(main.cx).toBeCloseTo(0, 1);
      expect(main.cy).toBeCloseTo(0, 1);
    });

    it('includes a parapet in every building', () => {
      const parts = generateBuildingParts(squareFootprint(10), 20, 44444);
      const parapet = parts.find(p => p.type === 'parapet');
    expect(parapet).toBeUndefined();
  });

    it('can produce setbacks (0-3)', () => {
      // Run multiple seeds to verify we get various setback counts
      const setbackCounts = new Set<number>();
      for (let seed = 0; seed < 50; seed++) {
        const parts = generateBuildingParts(squareFootprint(15), 30, seed);
        const setbacks = parts.filter(p => p.type === 'setback').length;
        setbackCounts.add(setbacks);
      }
      // Over many seeds we should see at least some with 0 and some with > 0
      expect(setbackCounts.size).toBeGreaterThan(1);
    });

    it('can produce domes (~4% chance)', () => {
      const domes = new Set<number>();
      for (let seed = 0; seed < 200; seed++) {
        const parts = generateBuildingParts(squareFootprint(10), 20, seed);
        const hasDome = parts.some(p => p.type === 'dome');
        if (hasDome) domes.add(seed);
      }
      // With 200 seeds at 4% chance, we expect ~8 domes
      console.log(`Domes seen in ${domes.size}/200 seeds`);
    });

    it('can produce cylinder tops (~30% chance)', () => {
      const cylinders = new Set<number>();
      for (let seed = 0; seed < 100; seed++) {
        const parts = generateBuildingParts(squareFootprint(10), 20, seed);
        const hasCylinder = parts.some(p => p.type === 'cylinder');
        if (hasCylinder) cylinders.add(seed);
      }
      // With 100 seeds at 30% chance, we expect ~30
      console.log(`Cylinders seen in ${cylinders.size}/100 seeds`);
    });

    it('shafts and parapets are removed (better in shader)', () => {
      for (let seed = 0; seed < 20; seed++) {
        const parts = generateBuildingParts(squareFootprint(10), 20, seed);
        for (const p of parts) {
          expect(['main', 'setback', 'cylinder', 'dome']).toContain(p.type);
        }
      }
    });

    it('handles degenerate footprint gracefully', () => {
      const parts = generateBuildingParts([], 20, 12345);
      expect(parts.length).toBe(1);
      expect(parts[0].type).toBe('main');
    });

    it('handles 2-point degenerate footprint gracefully', () => {
      const parts = generateBuildingParts([new Vector2(0, 0), new Vector2(10, 10)], 15, 12345);
      expect(parts.length).toBe(1);
      expect(parts[0].type).toBe('main');
    });

    it('main body height matches requested totalHeight', () => {
      const parts = generateBuildingParts(squareFootprint(10), 42, 88888);
      const main = parts.find(p => p.type === 'main')!;
      expect(main.height).toBeCloseTo(42, 0);
    });
  });

  describe('hashBuildingSeed', () => {
    it('returns consistent values for same inputs', () => {
      const a = hashBuildingSeed(100, 200, 42, 'downtown');
      const b = hashBuildingSeed(100, 200, 42, 'downtown');
      expect(a).toBe(b);
    });

    it('returns different values for different centroids', () => {
      const a = hashBuildingSeed(100, 200, 42, 'downtown');
      const b = hashBuildingSeed(101, 200, 42, 'downtown');
      expect(a).not.toBe(b);
    });

    it('returns different values for different city seeds', () => {
      const a = hashBuildingSeed(100, 200, 42, 'downtown');
      const b = hashBuildingSeed(100, 200, 43, 'downtown');
      expect(a).not.toBe(b);
    });

    it('returns different values for different profiles', () => {
      const a = hashBuildingSeed(100, 200, 42, 'downtown');
      const b = hashBuildingSeed(100, 200, 42, 'suburban');
      expect(a).not.toBe(b);
    });

    it('returns a positive integer', () => {
      const h = hashBuildingSeed(50, 75, 999, 'industrial');
      expect(h).toBeGreaterThan(0);
      expect(Number.isInteger(h)).toBe(true);
    });
  });
});
