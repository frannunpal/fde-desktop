/**
 * KeplerDataAdapter — Domain data → GeoJSON for kepler.gl
 *
 * Works with real Domain types (Vector2 from three.js).
 */

import type { FeatureCollection, Feature, Polygon, Point } from 'geojson';
import type { Building } from '../../Domain/Entities';
import type { StreetLightPosition } from '../Store/types';

function localToLatLng(
  x: number,
  y: number,
  center: { lat: number; lon: number },
): [number, number] {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
  return [center.lon + x / metersPerDegreeLon, center.lat + y / metersPerDegreeLat];
}

export function buildingsToGeoJson(
  buildings: Building[],
  center: { lat: number; lon: number },
): FeatureCollection {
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
          neighbourhoodId: (b.attributes as any)?.neighborhoodId ?? null,
          name: b.id,
          area: 100,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [b.footprint.map(p => localToLatLng(p.x, p.y, center))],
        },
      }),
    ),
  };
}

export function streetLightsToGeoJson(
  lights: StreetLightPosition[],
  center: { lat: number; lon: number },
): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: lights.map(
      (l): Feature<Point> => ({
        type: 'Feature',
        properties: { type: 'streetlight', intensity: l.intensity ?? 1.5 },
        geometry: {
          type: 'Point',
          coordinates: localToLatLng(l.position?.x ?? l.x ?? 0, l.position?.y ?? l.y ?? 0, center),
        },
      }),
    ),
  };
}
