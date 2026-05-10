declare module '@mapbox/mapbox-gl-geocoder' {
  import type { Map, IControl } from 'mapbox-gl';

  interface GeocoderOptions {
    accessToken?: string;
    mapboxgl?: unknown;
    flyTo?: boolean;
    placeholder?: string;
    zoom?: number;
    limit?: number;
    types?: string;
    countries?: string;
    language?: string;
    bbox?: [number, number, number, number];
    reverseGeocoding?: boolean;
    localGeocoder?: (query: string) => Promise<GeocodingFeature[]>;
  }

  interface GeocodingFeature {
    id: string;
    place_name: string;
    place_type: string[];
    center: [number, number];
    geometry: { type: string; coordinates: [number, number] };
    address?: string;
    name: string;
    properties?: Record<string, unknown>;
    context?: Array<{ id: string; text: string }>;
  }

  export default class MapboxGeocoder implements IControl {
    constructor(options?: GeocoderOptions);
    onAdd(map: Map): HTMLElement;
    onRemove(map: Map): void;
    getResult(): GeocodingFeature | undefined;
    query(query: string): Promise<GeocodingFeature[]>;
    setInput(input: string): this;
    set proximity(value: number);
    get proximity(): number;
  }
}
