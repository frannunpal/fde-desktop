/**
 * useSceneData3D - React hook for 3D scene data
 *
 * Memoizes and transforms mapData from the store into formats
 * suitable for 3D rendering. Works with SceneCoordinator to
 * convert coordinates.
 *
 * @see PLAN-3D-Refinado.md - FASE 3: Presentation Hooks
 */

import { useMemo } from 'react';
import { Vector2 } from 'three';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import type { Building } from '../../Domain/Entities/Building';
import { DEFAULT_Z_LEVELS, type ZLevels } from '../../Shared/Constants/zLevels';

/**
 * Terrain layer data for 3D rendering
 */
export interface TerrainLayer3D {
  /** Polygon vertices in world coordinates */
  vertices: Array<{ x: number; y: number; z: number }>;
  /** Indices for triangulation */
  indices: number[];
  /** Z-level for this layer */
  zLevel: number;
}

/**
 * Road data grouped by type
 */
export interface Roads3D {
  main: Vector2[][];
  major: Vector2[][];
  minor: Vector2[][];
}

/**
 * Scene data for 3D rendering
 */
export interface UseSceneData3DReturn {
  /** Whether scene data is available */
  isReady: boolean;
  /** Buildings from store */
  buildings: Building[];
  /** Roads (raw Vector2 arrays) */
  roads: Roads3D | null;
  /** Coastline polygon */
  coastline: Vector2[] | null;
  /** Sea polygon */
  seaPolygon: Vector2[] | null;
  /** River polygon */
  riverPolygon: Vector2[] | null;
  /** Parks */
  parks: Vector2[][];
  /** Z-levels defaults */
  zLevels: ZLevels;
  /** Total building count */
  buildingCount: number;
  /** Total road count (all types) */
  roadCount: { main: number; major: number; minor: number };
}

/**
 * Hook for accessing 3D scene data
 *
 * Memoizes store data for efficient rendering.
 */
export function useSceneData3D(): UseSceneData3DReturn {
  const mapData = useCitiesStore(s => s.mapData);
  const buildings = useCitiesStore(s => s.buildings);

  // Memoize roads conversion
  const roads = useMemo((): Roads3D | null => {
    if (!mapData) return null;

    return {
      main: mapData.roads.main,
      major: mapData.roads.major,
      minor: mapData.roads.minor,
    };
  }, [mapData]);

  // Memoize terrain polygons
  const terrainData = useMemo(() => {
    if (!mapData) return null;

    return {
      coastline: mapData.coastline,
      seaPolygon: mapData.seaPolygon,
      riverPolygon: mapData.riverPolygon,
      parks: mapData.parks,
    };
  }, [mapData]);

  // Count roads
  const roadCount = useMemo(() => {
    if (!roads) return { main: 0, major: 0, minor: 0 };
    return {
      main: roads.main.length,
      major: roads.major.length,
      minor: roads.minor.length,
    };
  }, [roads]);

  return {
    isReady: mapData !== null && buildings.length > 0,
    buildings,
    roads,
    coastline: terrainData?.coastline ?? null,
    seaPolygon: terrainData?.seaPolygon ?? null,
    riverPolygon: terrainData?.riverPolygon ?? null,
    parks: terrainData?.parks ?? [],
    zLevels: DEFAULT_Z_LEVELS,
    buildingCount: buildings.length,
    roadCount,
  };
}

/**
 * Get terrain polygons with Z-levels
 *
 * Returns terrain data with explicit z-levels for rendering
 */
export function useTerrainWithZLevels(): {
  ground: { polygon: Vector2[]; zLevel: number } | null;
  sea: { polygon: Vector2[]; zLevel: number } | null;
  river: { polygon: Vector2[]; zLevel: number } | null;
  parks: Array<{ polygon: Vector2[]; zLevel: number }>;
} | null {
  const mapData = useCitiesStore(s => s.mapData);

  return useMemo(() => {
    if (!mapData) return null;

    return {
      ground:
        mapData.coastline.length > 0
          ? { polygon: mapData.coastline, zLevel: DEFAULT_Z_LEVELS.ground }
          : null,
      sea:
        mapData.seaPolygon.length > 0
          ? { polygon: mapData.seaPolygon, zLevel: DEFAULT_Z_LEVELS.sea }
          : null,
      river:
        mapData.riverPolygon.length > 0
          ? { polygon: mapData.riverPolygon, zLevel: DEFAULT_Z_LEVELS.river }
          : null,
      parks: mapData.parks.map(park => ({
        polygon: park,
        zLevel: DEFAULT_Z_LEVELS.parks,
      })),
    };
  }, [mapData]);
}

/**
 * Get roads with metadata for rendering
 */
export function useRoadsWithMetadata(): Array<{
  polyline: Vector2[];
  type: 'main' | 'major' | 'minor';
  width: number;
  zLevel: number;
}> | null {
  const mapData = useCitiesStore(s => s.mapData);
  const roadWidthMain = useCitiesStore(s => s.roadWidthMain);
  const roadWidthMajor = useCitiesStore(s => s.roadWidthMajor);
  const roadWidthMinor = useCitiesStore(s => s.roadWidthMinor);

  return useMemo(() => {
    if (!mapData) return null;

    const result: Array<{
      polyline: Vector2[];
      type: 'main' | 'major' | 'minor';
      width: number;
      zLevel: number;
    }> = [];

    // Main roads
    for (const polyline of mapData.roads.main) {
      result.push({
        polyline,
        type: 'main',
        width: roadWidthMain,
        zLevel: DEFAULT_Z_LEVELS.mainRoads,
      });
    }

    // Major roads
    for (const polyline of mapData.roads.major) {
      result.push({
        polyline,
        type: 'major',
        width: roadWidthMajor,
        zLevel: DEFAULT_Z_LEVELS.majorRoads,
      });
    }

    // Minor roads
    for (const polyline of mapData.roads.minor) {
      result.push({
        polyline,
        type: 'minor',
        width: roadWidthMinor,
        zLevel: DEFAULT_Z_LEVELS.minorRoads,
      });
    }

    return result;
  }, [mapData, roadWidthMain, roadWidthMajor, roadWidthMinor]);
}
