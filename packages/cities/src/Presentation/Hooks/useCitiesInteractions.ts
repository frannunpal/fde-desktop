import { useCallback } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../Infrastructure/Stores/citiesFilterStore';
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
    const filterStore = useCitiesFilterStore.getState();
    const isDeselecting = filterStore.selectedBuildingId === buildingId;

    filterStore.setSelectedBuildingId(isDeselecting ? null : buildingId);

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
    const filterStore = useCitiesFilterStore.getState();
    const isDeselecting = filterStore.selectedBuildingId === building.id;
    filterStore.setSelectedBuildingId(isDeselecting ? null : building.id);
    if (!isDeselecting && building.footprint.length > 0) {
      const center = store.geoCoordinates ?? { lat: 39.17, lon: -3.02 };
      const metersPerDegreeLat = 111320;
      const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
      const coords: [number, number][] = building.footprint.map(p => [
        center.lon + p.x / metersPerDegreeLon,
        center.lat - p.y / metersPerDegreeLat,
      ]);
      const height = building.height ?? 20;
      store.setFlyToTarget(
        computeBuildingFlyTarget(coords, height, { bearing: store.camBearing }),
      );
    }
  }, []);

  return { handleBuildingClick, handleBuildingHover, handleBuildingSelect };
}
