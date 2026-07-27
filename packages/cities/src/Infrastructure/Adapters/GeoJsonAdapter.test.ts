/**
 * GeoJsonAdapter Tests
 *
 * Tests the conversion of domain types to GeoJSON FeatureCollections.
 */
import { describe, it, expect } from 'vitest';
import type { Vector2 } from 'three';
import type { Building } from '../../Domain/Entities';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';
import {
  buildingsToGeoJson,
  roadsToGeoJson,
  parksToGeoJson,
  coastlineToGeoJson,
  riverToGeoJson,
  seaPolygonToGeoJson,
  buildingsRoadsToGeoJson,
  mapDataToGeoJson,
} from './GeoJsonAdapter';

// =============================================================================
// Helpers
// =============================================================================

const CENTER = { lat: 39.4699, lon: -0.3763 };

function vec(x: number, y: number): Vector2 {
  return { x, y } as Vector2;
}

function makeBuilding(id: string, footprint: Vector2[], height = 10): Building {
  return {
    id,
    footprint,
    height,
    roofType: 'flat',
    attributes: { neighborhoodId: 'n1' },
  } as unknown as Building;
}

function emptyMapData(): GeneratedMapData {
  return {
    roads: { main: [], major: [], minor: [] },
    coastline: [],
    seaPolygon: [],
    riverPolygon: [],
    parks: [],
  };
}

// =============================================================================
// localToLatLng coordinate conversion
// =============================================================================

describe('localToLatLng conversion', () => {
  it('center point maps to center lat/lon', () => {
    const result = buildingsToGeoJson([makeBuilding('b1', [vec(0, 0)])], CENTER);
    expect(result.features[0].geometry.coordinates[0][0]).toEqual([CENTER.lon, CENTER.lat]);
  });

  it('positive x shifts longitude east', () => {
    const result = buildingsToGeoJson([makeBuilding('b1', [vec(111320, 0)])], { lat: 0, lon: 0 });
    // At equator, 111320m ≈ 1° longitude
    const lon = result.features[0].geometry.coordinates[0][0][0];
    expect(lon).toBeCloseTo(1, 0);
  });

  it('positive y shifts latitude south (Y-down canvas convention)', () => {
    const result = buildingsToGeoJson([makeBuilding('b1', [vec(0, 111320)])], { lat: 0, lon: 0 });
    const lat = result.features[0].geometry.coordinates[0][0][1];
    expect(lat).toBeCloseTo(-1, 0);
  });
});

// =============================================================================
// buildingsToGeoJson
// =============================================================================

describe('buildingsToGeoJson()', () => {
  it('returns a FeatureCollection', () => {
    const result = buildingsToGeoJson([], CENTER);
    expect(result.type).toBe('FeatureCollection');
    expect(result.features).toEqual([]);
  });

  it('converts a single building with footprint', () => {
    const footprint = [vec(0, 0), vec(100, 0), vec(100, 100), vec(0, 100)];
    const building = makeBuilding('test-bld-1', footprint, 25);

    const result = buildingsToGeoJson([building], CENTER);

    expect(result.features).toHaveLength(1);
    const f = result.features[0];
    expect(f.id).toBe('test-bld-1');
    expect(f.type).toBe('Feature');
    expect(f.geometry.type).toBe('Polygon');
    expect(f.properties.height).toBe(25);
    expect(f.properties.roofType).toBe('flat');
    expect(f.properties.color).toBe('#c9a96e');
    expect(f.properties.neighbourhoodId).toBe('n1');
  });

  it('converts multiple buildings', () => {
    const b1 = makeBuilding('b1', [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)], 10);
    const b2 = makeBuilding('b2', [vec(20, 0), vec(30, 0), vec(30, 10), vec(20, 10)], 20);

    const result = buildingsToGeoJson([b1, b2], CENTER);

    expect(result.features).toHaveLength(2);
    expect(result.features[0].id).toBe('b1');
    expect(result.features[1].id).toBe('b2');
  });

  it('handles buildings with missing attributes gracefully', () => {
    const b = makeBuilding('b1', [vec(0, 0)]);
    (b as Record<string, unknown>).attributes = undefined;
    const result = buildingsToGeoJson([b], CENTER);
    expect(result.features[0].properties.neighbourhoodId).toBeNull();
  });
});

// =============================================================================
// roadsToGeoJson
// =============================================================================

describe('roadsToGeoJson()', () => {
  const roads = {
    main: [[vec(0, 0), vec(100, 0)]],
    major: [[vec(0, 50), vec(100, 50)]],
    minor: [[vec(0, 100), vec(100, 100)]],
  };

  it('converts roads to LineString features', () => {
    const result = roadsToGeoJson(roads, CENTER);
    expect(result.type).toBe('FeatureCollection');
    expect(result.features).toHaveLength(3);
  });

  it('assigns correct road type properties', () => {
    const result = roadsToGeoJson(roads, CENTER);
    expect(result.features[0].properties.type).toBe('main-road');
    expect(result.features[0].properties.width).toBe(3);
    expect(result.features[1].properties.type).toBe('major-road');
    expect(result.features[1].properties.width).toBe(2);
    expect(result.features[2].properties.type).toBe('minor-road');
    expect(result.features[2].properties.width).toBe(1);
  });

  it('skips roads with fewer than 2 vertices', () => {
    const shortRoads = {
      main: [[vec(0, 0)]],
      major: [],
      minor: [],
    };
    const result = roadsToGeoJson(shortRoads, CENTER);
    expect(result.features).toHaveLength(0);
  });
});

// =============================================================================
// parksToGeoJson
// =============================================================================

describe('parksToGeoJson()', () => {
  it('converts park polygons', () => {
    const park = [vec(0, 0), vec(50, 0), vec(50, 50), vec(0, 50)];
    const result = parksToGeoJson([park], CENTER);
    expect(result.features).toHaveLength(1);
    expect(result.features[0].properties.type).toBe('park');
    expect(result.features[0].geometry.type).toBe('Polygon');
  });

  it('generates sequential park IDs', () => {
    const parks = [
      [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)],
      [vec(20, 0), vec(30, 0), vec(30, 10), vec(20, 10)],
    ];
    const result = parksToGeoJson(parks, CENTER);
    expect(result.features).toHaveLength(2);
    expect(result.features[0].id).toBe('park-0');
    expect(result.features[1].id).toBe('park-1');
  });

  it('returns empty FeatureCollection for empty parks array', () => {
    const result = parksToGeoJson([], CENTER);
    expect(result.features).toHaveLength(0);
  });
});

// =============================================================================
// coastlineToGeoJson
// =============================================================================

describe('coastlineToGeoJson()', () => {
  it('converts coastline to LineString', () => {
    const coastline = [vec(0, 0), vec(100, 50), vec(200, 100)];
    const result = coastlineToGeoJson(coastline, CENTER);
    expect(result.features).toHaveLength(1);
    expect(result.features[0].geometry.type).toBe('LineString');
    expect(result.features[0].properties.type).toBe('coastline');
    expect(result.features[0].id).toBe('coastline');
  });

  it('returns empty for coastline with <2 vertices', () => {
    expect(coastlineToGeoJson([vec(0, 0)], CENTER).features).toHaveLength(0);
    expect(coastlineToGeoJson([], CENTER).features).toHaveLength(0);
  });
});

// =============================================================================
// riverToGeoJson
// =============================================================================

describe('riverToGeoJson()', () => {
  it('converts river polygon to Polygon', () => {
    const river = [vec(0, 0), vec(10, 5), vec(0, 10)];
    const result = riverToGeoJson(river, CENTER);
    expect(result.features).toHaveLength(1);
    expect(result.features[0].geometry.type).toBe('Polygon');
    expect(result.features[0].properties.type).toBe('river');
    expect(result.features[0].id).toBe('river');
  });

  it('returns empty for river with <3 vertices', () => {
    const result = riverToGeoJson([vec(0, 0), vec(1, 1)], CENTER);
    expect(result.features).toHaveLength(0);
  });
});

// =============================================================================
// seaPolygonToGeoJson
// =============================================================================

describe('seaPolygonToGeoJson()', () => {
  it('converts sea polygon', () => {
    const sea = [vec(0, 0), vec(100, 0), vec(100, 100), vec(0, 100)];
    const result = seaPolygonToGeoJson(sea, CENTER);
    expect(result.features).toHaveLength(1);
    expect(result.features[0].geometry.type).toBe('Polygon');
    expect(result.features[0].properties.type).toBe('sea-polygon');
    expect(result.features[0].id).toBe('sea-polygon');
  });

  it('returns empty for sea polygon with <3 vertices', () => {
    const result = seaPolygonToGeoJson([vec(0, 0), vec(1, 1)], CENTER);
    expect(result.features).toHaveLength(0);
  });
});

// =============================================================================
// buildingsRoadsToGeoJson
// =============================================================================

describe('buildingsRoadsToGeoJson()', () => {
  it('combines buildings and roads in a single FeatureCollection', () => {
    const buildings = [makeBuilding('b1', [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)])];
    const roads = {
      main: [[vec(0, 0), vec(100, 0)]],
      major: [],
      minor: [],
    };

    const result = buildingsRoadsToGeoJson(buildings, roads, CENTER);

    // 1 building + 1 road = 2 features
    expect(result.features).toHaveLength(2);
  });

  it('marks features with featureType', () => {
    const buildings = [makeBuilding('b1', [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)])];
    const roads = {
      main: [[vec(0, 0), vec(100, 0)]],
      major: [[vec(0, 50), vec(100, 50)]],
      minor: [[vec(0, 100), vec(100, 100)]],
    };

    const result = buildingsRoadsToGeoJson(buildings, roads, CENTER);

    expect(result.features[0].properties.featureType).toBe('building');
    expect(result.features[1].properties.featureType).toBe('road_main');
    expect(result.features[2].properties.featureType).toBe('road_major');
    expect(result.features[3].properties.featureType).toBe('road_minor');
  });
});

// =============================================================================
// mapDataToGeoJson
// =============================================================================

describe('mapDataToGeoJson()', () => {
  it('returns all layers', () => {
    const mapData = emptyMapData();
    const buildings = [makeBuilding('b1', [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)])];

    const result = mapDataToGeoJson(mapData, buildings, CENTER);

    expect(result).toHaveProperty('buildings');
    expect(result).toHaveProperty('roads');
    expect(result).toHaveProperty('parks');
    expect(result).toHaveProperty('coastline');
    expect(result).toHaveProperty('river');
    expect(result).toHaveProperty('seaPolygon');
  });

  it('buildings layer has correct features', () => {
    const mapData = emptyMapData();
    const buildings = [makeBuilding('b1', [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)])];

    const result = mapDataToGeoJson(mapData, buildings, CENTER);

    expect(result.buildings.features).toHaveLength(1);
    expect(result.buildings.features[0].id).toBe('b1');
    expect(result.roads.features).toHaveLength(0);
    expect(result.parks.features).toHaveLength(0);
  });

  it('roads layer reflects mapData', () => {
    const mapData = emptyMapData();
    mapData.roads.main = [[vec(0, 0), vec(100, 0)]];
    const result = mapDataToGeoJson(mapData, [], CENTER);
    expect(result.roads.features).toHaveLength(1);
    expect(result.roads.features[0].properties.type).toBe('main-road');
  });
});
