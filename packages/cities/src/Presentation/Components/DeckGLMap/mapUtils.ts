/**
 * mapUtils - Shared Mapbox GL helper functions
 */
import type { Map, GeoJSONSource, AnyLayer } from 'mapbox-gl';

export function ensureSource(m: Map, id: string, data: GeoJSON.FeatureCollection) {
  if (!m.getSource(id)) {
    m.addSource(id, { type: 'geojson', data });
  } else {
    (m.getSource(id) as GeoJSONSource).setData(data);
  }
}

export function ensureLayer(m: Map, layer: AnyLayer) {
  if (!m.getLayer(layer.id)) {
    m.addLayer(layer);
  }
}
