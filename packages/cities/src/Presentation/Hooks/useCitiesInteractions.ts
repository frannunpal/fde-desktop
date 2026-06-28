import { useCallback } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../../Infrastructure/Stores/citiesUIStore';
import { computeBuildingFlyTarget } from '../../Shared/Utils/computeBuildingFlyTarget';
import type { Building } from '../../Domain/Entities';

export interface BuildingInteractionHandlers {
  handleBuildingClick: (buildingId: string, feature: unknown) => void;
  handleBuildingHover: (buildingId: string | null) => void;
  /** Select a building from the domain entity (e.g. filter list) — triggers scanner + flyTo */
  handleBuildingSelect: (building: Building) => void;
}

export function useCitiesInteractions(): BuildingInteractionHandlers {
  const handleBuildingClick = useCallback((buildingId: string, feature: unknown) => {
    const store = useCitiesStore.getState();
    const uiStore = useCitiesUIStore.getState();
    const isDeselecting = uiStore.selectedBuildingId === buildingId;

    uiStore.setSelectedBuildingId(isDeselecting ? null : buildingId);

    if (!isDeselecting) {
      const coords = (feature as { geometry?: { coordinates?: [number, number][][] } })?.geometry
        ?.coordinates?.[0];
      if (coords && coords.length > 0) {
        const height = (feature as any)?.properties?.height ?? 20;
        store.setFlyToTarget(
          computeBuildingFlyTarget(coords, height, { bearing: store.camBearing }),
        );
      }
    }
  }, []);

  const handleBuildingHover = useCallback((buildingId: string | null) => {
    const uiStore = useCitiesUIStore.getState();
    if (uiStore.hoveredBuildingId !== buildingId) {
      uiStore.setHoveredBuildingId(buildingId);
    }
    const canvas = document.querySelector('.mapboxgl-canvas') as HTMLCanvasElement | null;
    if (canvas) {
      canvas.style.cursor = buildingId ? 'pointer' : '';
    }
  }, []);

  const handleBuildingSelect = useCallback((building: Building) => {
    const store = useCitiesStore.getState();
    const uiStore = useCitiesUIStore.getState();
    const isDeselecting = uiStore.selectedBuildingId === building.id;
    uiStore.setSelectedBuildingId(isDeselecting ? null : building.id);
    if (!isDeselecting && building.footprint.length > 0) {
      const center = store.geoCoordinates ?? { lat: 39.17, lon: -3.02 };
      const metersPerDegreeLat = 111320;
      const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
      const coords: [number, number][] = building.footprint.map(p => [
        center.lon + p.x / metersPerDegreeLon,
        center.lat - p.y / metersPerDegreeLat,
      ]);
      const height = building.height ?? 20;
      store.setFlyToTarget(computeBuildingFlyTarget(coords, height, { bearing: store.camBearing }));
      // Also set threeFlyToTarget for Three.js: compute local-space centroid from footprint
      const cx = building.footprint.reduce((s, p) => s + p.x, 0) / building.footprint.length;
      const cy = building.footprint.reduce((s, p) => s + p.y, 0) / building.footprint.length;
      const localHeight = height * 1.5;
      store.setThreeFlyToTarget({ x: cx, y: localHeight, z: -cy });
    }
  }, []);

  return { handleBuildingClick, handleBuildingHover, handleBuildingSelect };
}
