/**
 * GeoJsonAdapter — Domain data → GeoJSON for deck.gl
 *
 * Converts city domain types to GeoJSON for rendering with deck.gl.
 */

import type { FeatureCollection, Feature, Polygon, LineString, MultiLineString } from 'geojson';
import type { Building } from '../../Domain/Entities';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';
import type { Vector2 } from 'three';

// ============================================================================
// Coordinate conversion
// ============================================================================

function localToLatLng(
  x: number,
  y: number,
  center: { lat: number; lon: number },
): [number, number] {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
  // Y is negated: in domain space Y+ points down (canvas convention),
  // but in geographic space lat+ points north. Negating Y maps the
  // south side of the local map to a lower latitude correctly.
  return [center.lon + x / metersPerDegreeLon, center.lat - y / metersPerDegreeLat];
}

function vectorToLatLng(v: Vector2, center: { lat: number; lon: number }): [number, number] {
  return localToLatLng(v.x, v.y, center);
}

// ============================================================================
// Buildings
// ============================================================================

export function buildingsToGeoJson(
  buildings: Building[],
  center: { lat: number; lon: number },
): FeatureCollection {
  if (buildings.length === 0) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: buildings.map(
      (b): Feature<Polygon> => ({
        type: 'Feature',
        id: b.id,
        properties: {
          buildingId: b.id,
          height: b.height,
          roofType: b.roofType,
          color: '#c9a96e',
          neighbourhoodId: b.attributes?.neighborhoodId ?? null,
          name: b.id,
          area: 100,
          // All BuildingAttributes — enables filtering on any attribute
          residents: b.attributes?.residents ?? 0,
          manager: b.attributes?.manager ?? '',
          ipAddress: b.attributes?.ipAddress ?? '',
          securityLevel: b.attributes?.securityLevel ?? 'medium',
          buildingCode: b.attributes?.buildingCode ?? '',
        } as Record<string, unknown> & {
          buildingId: string;
          height: number;
          roofType: string;
          color: string;
          neighbourhoodId: string | null;
          name: string;
          area: number;
          residents: number;
          manager: string;
          ipAddress: string;
          securityLevel: string;
          buildingCode: string;
        },
        geometry: {
          type: 'Polygon',
          coordinates: [b.footprint.map(p => vectorToLatLng(p, center))],
        },
      }),
    ),
  };
}

// ============================================================================
// Roads
// ============================================================================

export function roadsToGeoJson(
  roads: { main: Vector2[][]; major: Vector2[][]; minor: Vector2[][] },
  center: { lat: number; lon: number },
): FeatureCollection {
  const features: Feature<LineString | MultiLineString>[] = [];

  // Main roads - thicker, primary
  roads.main.forEach(road => {
    if (road.length < 2) return;
    features.push({
      type: 'Feature',
      properties: { type: 'main-road', width: 3 },
      geometry: {
        type: 'LineString',
        coordinates: road.map(v => vectorToLatLng(v, center)),
      },
    });
  });

  // Major roads - medium thickness
  roads.major.forEach(road => {
    if (road.length < 2) return;
    features.push({
      type: 'Feature',
      properties: { type: 'major-road', width: 2 },
      geometry: {
        type: 'LineString',
        coordinates: road.map(v => vectorToLatLng(v, center)),
      },
    });
  });

  // Minor roads - thinner, local
  roads.minor.forEach(road => {
    if (road.length < 2) return;
    features.push({
      type: 'Feature',
      properties: { type: 'minor-road', width: 1 },
      geometry: {
        type: 'LineString',
        coordinates: road.map(v => vectorToLatLng(v, center)),
      },
    });
  });

  return { type: 'FeatureCollection', features };
}

// ============================================================================
// Parks
// ============================================================================

export function parksToGeoJson(
  parks: Vector2[][],
  center: { lat: number; lon: number },
): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: parks.map(
      (park, idx): Feature<Polygon> => ({
        type: 'Feature',
        id: `park-${idx}`,
        properties: { type: 'park', name: `Park ${idx + 1}` },
        geometry: {
          type: 'Polygon',
          coordinates: [park.map(v => vectorToLatLng(v, center))],
        },
      }),
    ),
  };
}

// ============================================================================
// Coastline
// ============================================================================

export function coastlineToGeoJson(
  coastline: Vector2[],
  center: { lat: number; lon: number },
): FeatureCollection {
  if (coastline.length < 2) return { type: 'FeatureCollection', features: [] };

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'coastline',
        properties: { type: 'coastline' },
        geometry: {
          type: 'LineString',
          coordinates: coastline.map(v => vectorToLatLng(v, center)),
        },
      },
    ],
  };
}

// ============================================================================
// River
// ============================================================================

export function riverToGeoJson(
  riverPolygon: Vector2[],
  center: { lat: number; lon: number },
): FeatureCollection {
  if (riverPolygon.length < 3) return { type: 'FeatureCollection', features: [] };

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'river',
        properties: { type: 'river' },
        geometry: {
          type: 'Polygon',
          coordinates: [riverPolygon.map(v => vectorToLatLng(v, center))],
        },
      },
    ],
  };
}

// ============================================================================
// Sea polygon (city boundary)
// ============================================================================

export function seaPolygonToGeoJson(
  seaPolygon: Vector2[],
  center: { lat: number; lon: number },
): FeatureCollection {
  if (seaPolygon.length < 3) return { type: 'FeatureCollection', features: [] };

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'sea-polygon',
        properties: { type: 'sea-polygon' },
        geometry: {
          type: 'Polygon',
          coordinates: [seaPolygon.map(v => vectorToLatLng(v, center))],
        },
      },
    ],
  };
}

// ============================================================================
// Combined Buildings + Roads (for unified shadow casting)
// Buildings cast shadows on roads when in the same GeoJsonLayer.
// Each feature gets a `featureType` property to distinguish rendering.
// ============================================================================

export function buildingsRoadsToGeoJson(
  buildings: Building[],
  roads: { main: Vector2[][]; major: Vector2[][]; minor: Vector2[][] },
  center: { lat: number; lon: number },
): FeatureCollection {
  const features: Feature[] = [];

  // Buildings — featureType='building'
  buildings.forEach(b => {
    features.push({
      type: 'Feature',
      id: b.id,
      properties: {
        featureType: 'building',
        buildingId: b.id,
        height: b.height,
        roofType: b.roofType,
        color: '#c9a96e',
        neighbourhoodId: b.attributes?.neighborhoodId ?? null,
        name: b.id,
        area: 100,
        residents: b.attributes?.residents ?? 0,
        manager: b.attributes?.manager ?? '',
        ipAddress: b.attributes?.ipAddress ?? '',
        securityLevel: b.attributes?.securityLevel ?? 'medium',
        buildingCode: b.attributes?.buildingCode ?? '',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [b.footprint.map(p => vectorToLatLng(p, center))],
      },
    });
  });

  // Roads — featureType='road_main' | 'road_major' | 'road_minor'
  const addRoad = (road: Vector2[], type: 'road_main' | 'road_major' | 'road_minor') => {
    if (road.length < 2) return;
    features.push({
      type: 'Feature',
      properties: { featureType: type, roadType: type.replace('road_', '') },
      geometry: {
        type: 'LineString',
        coordinates: road.map(v => vectorToLatLng(v, center)),
      },
    });
  };

  roads.main.forEach(r => addRoad(r, 'road_main'));
  roads.major.forEach(r => addRoad(r, 'road_major'));
  roads.minor.forEach(r => addRoad(r, 'road_minor'));

  return { type: 'FeatureCollection', features };
}

// ============================================================================
// All map layers
// ============================================================================

export interface MapLayers {
  buildings: FeatureCollection;
  roads: FeatureCollection;
  parks: FeatureCollection;
  coastline: FeatureCollection;
  river: FeatureCollection;
  seaPolygon: FeatureCollection;
}

export function mapDataToGeoJson(
  mapData: GeneratedMapData,
  buildings: Building[],
  center: { lat: number; lon: number },
): MapLayers {
  return {
    buildings: buildingsToGeoJson(buildings, center),
    roads: roadsToGeoJson(mapData.roads, center),
    parks: parksToGeoJson(mapData.parks, center),
    coastline: coastlineToGeoJson(mapData.coastline, center),
    river: riverToGeoJson(mapData.riverPolygon, center),
    seaPolygon: seaPolygonToGeoJson(mapData.seaPolygon, center),
  };
}
