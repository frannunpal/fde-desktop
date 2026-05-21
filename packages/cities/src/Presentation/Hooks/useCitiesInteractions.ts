import { useCallback } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import type { Building } from '../../Domain/Entities';

export interface BuildingInteractionHandlers {
  handleBuildingClick: (buildingId: string, feature: unknown) => void;
  handleBuildingHover: (buildingId: string | null) => void;
  /** Select a building from the domain entity (e.g. filter list) — triggers scanner + flyTo */
  handleBuildingSelect: (building: Building) => void;
}

function computePolygonCentroid(coords: [number, number][]): [number, number] {
  const n = coords.length;
  let lonSum = 0;
  let latSum = 0;
  for (const [lon, lat] of coords) {
    lonSum += lon;
    latSum += lat;
  }
  return [lonSum / n, latSum / n];
}

export function useCitiesInteractions(): BuildingInteractionHandlers {
  const handleBuildingClick = useCallback((buildingId: string, feature: unknown) => {
    const store = useCitiesStore.getState();
    const isDeselecting = store.selectedBuildingId === buildingId;

    store.selectBuilding(isDeselecting ? null : buildingId);

    if (!isDeselecting) {
      const coords = (feature as { geometry?: { coordinates?: [number, number][][] } })?.geometry
        ?.coordinates?.[0];
      if (coords && coords.length > 0) {
        const [longitude, latitude] = computePolygonCentroid(coords);
        const height = (feature as any)?.properties?.height ?? 20;
        const zoom = 17 - Math.log2(Math.max(1, height / 20)) * 0.4 + (Math.random() - 0.5) * 0.5;
        store.setFlyToTarget({
          longitude,
          latitude,
          zoom: Math.max(15, Math.min(18, zoom)),
          pitch: 60 + Math.random() * 15,
          bearing: store.camBearing,
        });
      }
    }
  }, []);

  const handleBuildingHover = useCallback((buildingId: string | null) => {
    const store = useCitiesStore.getState();
    if (store.hoveredBuildingId !== buildingId) {
      store.hoverBuilding(buildingId);
    }
    const canvas = document.querySelector('.mapboxgl-canvas') as HTMLCanvasElement | null;
    if (canvas) {
      canvas.style.cursor = buildingId ? 'pointer' : '';
    }
  }, []);

  const handleBuildingSelect = useCallback((building: Building) => {
    const store = useCitiesStore.getState();
    const isDeselecting = store.selectedBuildingId === building.id;
    store.selectBuilding(isDeselecting ? null : building.id);
    if (!isDeselecting && building.footprint.length > 0) {
      const center = store.geoCoordinates ?? { lat: 39.17, lon: -3.02 };
      const metersPerDegreeLat = 111320;
      const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
      let xSum = 0;
      let ySum = 0;
      for (const p of building.footprint) {
        xSum += p.x;
        ySum += p.y;
      }
      const n = building.footprint.length;
      const height = building.height ?? 20;
      const zoom = 17 - Math.log2(Math.max(1, height / 20)) * 0.4 + (Math.random() - 0.5) * 0.5;
      store.setFlyToTarget({
        longitude: center.lon + xSum / n / metersPerDegreeLon,
        latitude: center.lat - ySum / n / metersPerDegreeLat,
        zoom: Math.max(15, Math.min(18, zoom)),
        pitch: 60 + Math.random() * 15,
        bearing: store.camBearing,
      });
    }
  }, []);

  return { handleBuildingClick, handleBuildingHover, handleBuildingSelect };
}
