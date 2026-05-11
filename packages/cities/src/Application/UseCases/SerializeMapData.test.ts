import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import type { GeneratedMapData } from '../Ports/IMapGenerator';
import { mapDataToJSON, mapDataFromJSON } from './SerializeMapData';

function buildSampleMapData(): GeneratedMapData {
  return {
    roads: {
      main: [
        [new Vector2(0, 0), new Vector2(10, 5)],
        [new Vector2(20, 20), new Vector2(30, 25), new Vector2(40, 30)],
      ],
      major: [[new Vector2(1, 1), new Vector2(2, 2)]],
      minor: [],
    },
    coastline: [new Vector2(0, 0), new Vector2(100, 0)],
    seaPolygon: [new Vector2(0, 100), new Vector2(100, 100), new Vector2(100, 200)],
    riverPolygon: [new Vector2(50, 0), new Vector2(60, 100)],
    coastlineRoads: [[new Vector2(0, 1), new Vector2(100, 1)]],
    secondaryRiver: [new Vector2(50, 5), new Vector2(55, 95)],
    parks: [[new Vector2(10, 10), new Vector2(15, 10), new Vector2(15, 15)]],
  };
}

describe('SerializeMapData', () => {
  it('round-trip preserves road counts and coordinates', () => {
    // Arrange
    const data = buildSampleMapData();

    // Act
    const restored = mapDataFromJSON(mapDataToJSON(data));

    // Assert
    expect(restored.roads.main).toHaveLength(2);
    expect(restored.roads.main[0]).toHaveLength(2);
    expect(restored.roads.main[1]).toHaveLength(3);
    expect(restored.roads.minor).toHaveLength(0);
    expect(restored.roads.main[0][0].x).toBe(0);
    expect(restored.roads.main[0][0].y).toBe(0);
    expect(restored.roads.main[1][2].x).toBe(40);
    expect(restored.roads.main[1][2].y).toBe(30);
  });

  it('rehydrates plain points back to Vector2 instances', () => {
    // Arrange
    const data = buildSampleMapData();

    // Act
    const restored = mapDataFromJSON(mapDataToJSON(data));

    // Assert
    expect(restored.coastline[0]).toBeInstanceOf(Vector2);
    expect(restored.parks[0][0]).toBeInstanceOf(Vector2);
    expect(restored.roads.main[0][0]).toBeInstanceOf(Vector2);
  });

  it('produces JSON-safe output (structuredClone-able)', () => {
    // Arrange
    const data = buildSampleMapData();

    // Act
    const json = mapDataToJSON(data);
    const cloned = JSON.parse(JSON.stringify(json));
    const restored = mapDataFromJSON(cloned);

    // Assert
    expect(restored.coastline[1].x).toBe(100);
    expect(restored.seaPolygon).toHaveLength(3);
  });

  it('preserves polygon structure (parks are arrays of arrays)', () => {
    // Arrange
    const data = buildSampleMapData();

    // Act
    const restored = mapDataFromJSON(mapDataToJSON(data));

    // Assert
    expect(restored.parks).toHaveLength(1);
    expect(restored.parks[0]).toHaveLength(3);
    expect(restored.parks[0][0].x).toBe(10);
  });
});
