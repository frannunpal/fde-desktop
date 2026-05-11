/**
 * Minimal type declaration for @mapbox/mapbox-gl-geocoder.
 *
 * The library ships without types. This covers only the API surface
 * used in useMapboxControls.ts so we can drop `as any` casts.
 *
 * Events:
 *   - 'result'  -> { result: { geometry: { coordinates: [number, number] } } }
 *   - 'clear'   -> emitted when input is cleared
 *   - 'loading' -> { query: string }
 *   - 'results' -> { results: unknown[] }
 *   - 'error'   -> { error: string }
 */
declare module '@mapbox/mapbox-gl-geocoder' {
  import type mapboxgl from 'mapbox-gl';

  interface MapboxGeocoderOptions {
    accessToken: string;
    mapboxgl: typeof mapboxgl;
    flyTo?: boolean;
    marker?: boolean;
    language?: string;
    countries?: string;
    placeholder?: string;
    zoom?: number;
    minLength?: number;
    limit?: number;
    types?: string;
    bbox?: [number, number, number, number];
    proximity?: { longitude: number; latitude: number };
    filter?: (feature: unknown) => boolean;
    localGeocoder?: unknown;
    reverseGeocoder?: boolean;
    enableGeolocation?: boolean;
    clearOnBlur?: boolean;
    clearAndBlurOnEsc?: boolean;
    clearOnRecent?: boolean;
    trackProximity?: boolean;
    collapsed?: boolean;
    clearButton?: boolean;
    reverseGeocode?: boolean;
    autocomplete?: boolean;
    fuzzyMatch?: boolean;
    routingCenter?: number[];
    externalGeocoder?: unknown;
  }

  type GeocoderEventMap = {
    result: { result: { geometry: { coordinates: [number, number] } } };
    clear: void;
    loading: { query: string };
    results: { results: unknown[] };
    error: { error: string };
  };

  class MapboxGeocoder {
    constructor(options?: MapboxGeocoderOptions);
    addTo(container: string | HTMLElement): this;
    on<T extends keyof GeocoderEventMap>(type: T, fn: (evt: GeocoderEventMap[T]) => void): this;
    off<T extends keyof GeocoderEventMap>(type: T, fn: (evt: GeocoderEventMap[T]) => void): this;
    query(query: string): this;
    setInput(value: string): this;
    clear(): this;
    getCenter(): { lat: () => number; lng: () => number };
    setZoom(zoom: number): this;
    remove(): void;
    _inputEl: HTMLInputElement;
    onAdd(map: mapboxgl.Map): HTMLElement;
    onRemove(): void;
  }

  export default MapboxGeocoder;
}
