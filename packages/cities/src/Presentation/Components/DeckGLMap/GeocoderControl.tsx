/**
 * GeocoderControl — React component that adds a MapboxGeocoder to the map
 *
 * Uses @mapbox/mapbox-gl-geocoder for address search + flyTo.
 * Must be used after map is loaded (mapInstance + mapLoaded).
 */

import { useEffect, useRef } from 'react';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

interface GeocoderControlProps {
  mapInstance: any;
  mapLoaded: boolean;
}

export function GeocoderControl({ mapInstance, mapLoaded }: GeocoderControlProps) {
  const geocoderRef = useRef<any>(null);

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded || !MAPBOX_TOKEN) return;

    let cancelled = false;

    const init = async () => {
      const mbgl = await import('mapbox-gl');
      const MapboxGeocoder = (await import('@mapbox/mapbox-gl-geocoder')).default;

      if (cancelled) return;

      const geocoder = new MapboxGeocoder({
        accessToken: MAPBOX_TOKEN!,
        mapboxgl: mbgl as unknown as NonNullable<
          ConstructorParameters<typeof MapboxGeocoder>[0]
        >['mapboxgl'],
        flyTo: false,
      });

      geocoder.on('result', (evt: { result: { geometry: { coordinates: [number, number] } } }) => {
        const [lng, lat] = evt.result.geometry.coordinates;
        map.flyTo({
          center: [lng, lat],
          zoom: 14,
          pitch: 45,
          bearing: 0,
          duration: 4000,
          essential: true,
        });
      });

      map.addControl(geocoder, 'top-right');
      geocoderRef.current = geocoder;
    };

    init();

    return () => {
      cancelled = true;
      if (geocoderRef.current) {
        geocoderRef.current.off('result');
        try {
          map?.removeControl(geocoderRef.current);
        } catch {
          // ignore if already removed
        }
        geocoderRef.current = null;
      }
    };
  }, [mapInstance, mapLoaded]);

  return null;
}
