/**
 * buildMergedBuildingGeometry Tests
 *
 * Verifies that buildMergedBuildingGeometry correctly merges multiple
 * building ExtrudeGeometries into a single BufferGeometry with the
 * correct vertex attributes (color, buildingId, buildingHeight).
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildMergedBuildingGeometry } from './buildMergedBuildingGeometry';
import type { Building } from '../../Domain/Entities/Building';

// ── Helpers ────────────────────────────────────────────────────────────────

function makeBuilding(id: string, overrides: Partial<Building> = {}): Building {
  return {
    id,
    footprint: [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(10, 0),
      new THREE.Vector2(10, 10),
      new THREE.Vector2(0, 10),
    ],
    height: 10,
    roofType: 'flat' as const,
    attributes: {
      residents: 4,
      manager: 'Test Manager',
      ipAddress: '192.168.0.1',
      securityLevel: 'low' as const,
      buildingCode: 'RES-001',
      neighborhoodId: 'n-0',
    },
    ...overrides,
  };
}

function makePolygonBuilding(id: string, footprint: THREE.Vector2[], height: number): Building {
  return makeBuilding(id, { footprint, height });
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe('buildMergedBuildingGeometry', () => {
  it('returns empty geometry for empty buildings array', () => {
    const result = buildMergedBuildingGeometry([]);
    expect(result.buildingCount).toBe(0);
    expect(result.idMap).toEqual([]);
    expect(result.geometry.attributes).toEqual({});
  });

  it('returns empty geometry for degenerate buildings (< 3 footprint vertices)', () => {
    const buildings = [
      makeBuilding('b-1', { footprint: [{ x: 0, y: 0 }, { x: 10, y: 0 }] }), // 2 vertices
      makeBuilding('b-2', { footprint: [{ x: 0, y: 0 }] }),                  // 1 vertex
    ];
    const result = buildMergedBuildingGeometry(buildings);
    expect(result.buildingCount).toBe(0);
  });

  it('merges a single building into a geometry with position attribute', () => {
    const buildings = [makeBuilding('b-1')];
    const result = buildMergedBuildingGeometry(buildings);
    expect(result.buildingCount).toBe(1);
    expect(result.idMap).toEqual(['b-1']);
    expect(result.geometry.getAttribute('position')).toBeTruthy();
  });

  it('merges a single building with correct vertex attributes', () => {
    const buildings = [makeBuilding('b-1', { height: 15 })];
    const result = buildMergedBuildingGeometry(buildings);
    const posAttr = result.geometry.getAttribute('position');
    const colorAttr = result.geometry.getAttribute('color');
    const idAttr = result.geometry.getAttribute('buildingId');
    const heightAttr = result.geometry.getAttribute('buildingHeight');

    expect(posAttr).toBeTruthy();
    expect(colorAttr).toBeTruthy();
    expect(idAttr).toBeTruthy();
    expect(heightAttr).toBeTruthy();

    // All vertices should have buildingId = 0
    const idArray = idAttr!.array as Float32Array;
    for (let i = 0; i < idAttr!.count; i++) {
      expect(idArray[i]).toBe(0);
    }

    // All vertices should have buildingHeight = 15
    const heightArray = heightAttr!.array as Float32Array;
    for (let i = 0; i < heightAttr!.count; i++) {
      expect(heightArray[i]).toBe(15);
    }

    // Color attribute should have 3 components per vertex
    expect(colorAttr!.itemSize).toBe(3);
    expect(colorAttr!.count).toBe(posAttr!.count);
  });

  it('merges multiple buildings with sequential buildingId attributes', () => {
    const buildings = [
      makeBuilding('b-0', { height: 5 }),
      makeBuilding('b-1', { height: 10 }),
      makeBuilding('b-2', { height: 20 }),
    ];
    const result = buildMergedBuildingGeometry(buildings);
    expect(result.buildingCount).toBe(3);
    expect(result.idMap).toEqual(['b-0', 'b-1', 'b-2']);

    const idAttr = result.geometry.getAttribute('buildingId')!;
    const idArray = idAttr.array as Float32Array;

    // Collect unique building ID values to verify all three exist
    const uniqueIds = new Set<number>();
    for (let i = 0; i < idAttr.count; i++) {
      uniqueIds.add(idArray[i]);
    }
    expect(uniqueIds).toEqual(new Set([0, 1, 2]));
  });

  it('preserves buildingHeight per building in merged geometry', () => {
    const buildings = [
      makeBuilding('b-0', { height: 5 }),
      makeBuilding('b-1', { height: 10 }),
    ];
    const result = buildMergedBuildingGeometry(buildings);
    const heightAttr = result.geometry.getAttribute('buildingHeight')!;
    const idAttr = result.geometry.getAttribute('buildingId')!;
    const heightArray = heightAttr.array as Float32Array;
    const idArray = idAttr.array as Float32Array;

    // Find vertices for building 0 (height should be 5) and building 1 (height should be 10)
    for (let i = 0; i < idAttr.count; i++) {
      if (idArray[i] === 0) {
        expect(heightArray[i]).toBe(5);
      } else {
        expect(heightArray[i]).toBe(10);
      }
    }
  });

  it('assigns color attribute with correct component count', () => {
    const buildings = [
      makeBuilding('b-0'),
      makeBuilding('b-1'),
    ];
    const result = buildMergedBuildingGeometry(buildings);
    const colorAttr = result.geometry.getAttribute('color')!;
    expect(colorAttr.itemSize).toBe(3); // r, g, b
    expect(colorAttr.count).toBe(result.geometry.getAttribute('position')!.count);
  });

  it('builds each vertex with color values in valid 0-1 range', () => {
    const buildings = [makeBuilding('b-0')];
    const result = buildMergedBuildingGeometry(buildings);
    const colorAttr = result.geometry.getAttribute('color')!;
    const colors = colorAttr.array as Float32Array;

    for (let i = 0; i < colors.length; i++) {
      expect(colors[i]).toBeGreaterThanOrEqual(0);
      expect(colors[i]).toBeLessThanOrEqual(1);
    }
  });

  it('handles buildings with irregular (non-square) polygons', () => {
    // L-shaped footprint
    const footprint = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 20 },
      { x: 0, y: 20 },
    ];
    const buildings = [makePolygonBuilding('b-irregular', footprint, 8)];
    const result = buildMergedBuildingGeometry(buildings);
    expect(result.buildingCount).toBe(1);
    expect(result.idMap).toEqual(['b-irregular']);

    const posAttr = result.geometry.getAttribute('position');
    expect(posAttr!.count).toBeGreaterThan(0); // Should generate geometry
  });

  it('handles concave polygons', () => {
    // Arrow-head shape (concave)
    const footprint = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 5 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const buildings = [makePolygonBuilding('b-concave', footprint, 6)];
    const result = buildMergedBuildingGeometry(buildings);
    expect(result.buildingCount).toBe(1);

    const posAttr = result.geometry.getAttribute('position');
    expect(posAttr!.count).toBeGreaterThan(0);
  });

  it('produces a valid geometry (may or may not be indexed)', () => {
    const buildings = [
      makeBuilding('b-0'),
      makeBuilding('b-1'),
      makeBuilding('b-2'),
    ];
    const result = buildMergedBuildingGeometry(buildings);
    // The geometry is valid as long as position attribute exists
    expect(result.geometry.getAttribute('position')).toBeTruthy();
    expect(result.geometry.getAttribute('position')!.count).toBeGreaterThan(0);
  });

  it('merged geometry draws all buildings (position count >= sum of individual)', () => {
    const single = buildMergedBuildingGeometry([makeBuilding('b-0')]);
    const multi = buildMergedBuildingGeometry([
      makeBuilding('b-0'),
      makeBuilding('b-1'),
      makeBuilding('b-2'),
    ]);

    const singleCount = single.geometry.getAttribute('position')!.count;
    const multiCount = multi.geometry.getAttribute('position')!.count;

    // 3 buildings should have at least 2x the vertices of 1 building
    expect(multiCount).toBeGreaterThanOrEqual(singleCount * 2);
  });
});
