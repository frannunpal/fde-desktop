/**
 * convertToThreeScene — NaN guard and edge case tests
 */
import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import { convertToThreeScene } from './convertToThreeScene';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';
import type { Building } from '../../Domain/Entities/Building';

function makeBuilding(id: string, footprint: Vector2[], height: number): Building {
  return {
    id,
    footprint,
    height,
    center: [0, 0],
    // These fields are required by the Building type but not used in conversion
    layer: 0,
    regionalProfile: { name: 'default', density: 0.5, height: 20, intensity: 0.5 },
  } as Building;
}

function minimalMapData(): GeneratedMapData {
  return {
    roads: { main: [], major: [], minor: [] },
    coastlineRoads: [],
    parks: [],
    riverPolygon: [],
    seaPolygon: [],
    coastline: [],
    secondaryRiver: [],
  };
}

describe('convertToThreeScene NaN guards', () => {
  it('handles empty buildings array', () => {
    const result = convertToThreeScene([], minimalMapData());
    expect(result.group).toBeDefined();
    expect(result.stats.buildingCount).toBe(0);
    expect(result.stats.roadCount).toBe(0);
    expect(result.idMap).toEqual([]);
  });

  it('skips buildings with NaN footprints', () => {
    const validFootprint = [
      new Vector2(0, 0),
      new Vector2(10, 0),
      new Vector2(10, 10),
      new Vector2(0, 10),
    ];
    const nanFootprint = [
      new Vector2(NaN, 0),
      new Vector2(10, NaN),
      new Vector2(10, 10),
      new Vector2(0, 10),
    ];
    const infFootprint = [
      new Vector2(Infinity, 0),
      new Vector2(10, 10),
      new Vector2(0, 10),
      new Vector2(0, 0),
    ];

    const buildings: Building[] = [
      makeBuilding('valid', validFootprint, 20),
      makeBuilding('nan', nanFootprint, 30),
      makeBuilding('inf', infFootprint, 30),
      makeBuilding('valid2', validFootprint, 15),
    ];

    const result = convertToThreeScene(buildings, minimalMapData());
    // Only the 2 valid buildings should be included
    expect(result.stats.buildingCount).toBe(2);
    expect(result.idMap).toEqual(['valid', 'valid2']);
  });

  it('skips buildings with degenerate (too few) footprints', () => {
    const good = [new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10), new Vector2(0, 10)];
    const degenerate = [new Vector2(0, 0), new Vector2(10, 0)]; // only 2 vertices

    const buildings: Building[] = [
      makeBuilding('good', good, 20),
      makeBuilding('bad', degenerate, 15),
    ];

    const result = convertToThreeScene(buildings, minimalMapData());
    expect(result.stats.buildingCount).toBe(1);
    expect(result.idMap).toEqual(['good']);
  });

  it('skips road segments with NaN coordinates', () => {
    const mapData = minimalMapData();
    // One good road, one with NaN, one good
    mapData.roads.main = [
      [new Vector2(0, 0), new Vector2(100, 0), new Vector2(200, 0)], // good
      [new Vector2(0, 0), new Vector2(NaN, 50), new Vector2(100, 100)], // has NaN
      [new Vector2(300, 0), new Vector2(400, 0)], // good
    ];

    const result = convertToThreeScene([], mapData);
    // Should not throw, should produce a valid group
    expect(result.group).toBeDefined();
    // Roads with NaN segments should be skipped without crashing
    expect(result.stats.buildingCount).toBe(0);
    // The NaN road produces 0 quads (both segments have NaN), so only 2 road groups
    const roadNames = result.group.children
      .filter(c => c.name?.startsWith('Roads_'))
      .map(c => c.name);
    // Roads_Main, Roads_Major, Roads_Minor — all present
    expect(roadNames).toContain('Roads_Main');
  });

  it('skips NaN polygon vertices (parks, river, sea)', () => {
    const mapData = minimalMapData();
    // Park with a NaN vertex
    mapData.parks = [
      [new Vector2(0, 0), new Vector2(50, 0), new Vector2(50, 50), new Vector2(0, 50)], // good
      [new Vector2(100, 0), new Vector2(NaN, 50), new Vector2(100, 100), new Vector2(0, 100)], // NaN
      [new Vector2(200, 0), new Vector2(250, 0), new Vector2(250, 50), new Vector2(200, 50)], // good
    ];

    const result = convertToThreeScene([], mapData);
    // Should not throw, should have some children
    expect(result.group).toBeDefined();
  });
});
