/**
 * useSceneCoordinator - React hook for SceneCoordinator
 *
 * Connects the Zustand store to SceneCoordinator and provides
 * memoized geometry parameters for 3D rendering.
 *
 * This is the Presentation layer's interface to the SceneCoordinator
 * service from the Application layer.
 *
 * @see PLAN-3D-Refinado.md - FASE 3: Presentation Hooks
 */

import { useMemo } from 'react';
import { Vector2 } from 'three';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { SceneCoordinator } from '../../Application/Services/SceneCoordinator';
import type { Building } from '../../Domain/Entities/Building';
import type { WorldCoordinate } from '../../Domain/ValueObjects/WorldCoordinate';
import type { BuildingMatrixParams } from '../../Application/Services/SceneCoordinator';

/**
 * Scene coordinator state
 */
export interface UseSceneCoordinatorReturn {
  /** Whether the coordinator is initialized */
  isInitialized: boolean;
  /** Scene bounds (world space) */
  bounds: {
    min: { x: number; z: number };
    max: { x: number; z: number };
    center: { x: number; z: number };
    maxDimension: number;
  } | null;
  /** Center offset in canvas coordinates */
  centerOffset: { x: number; y: number };
  /** Recommended camera position */
  cameraPosition: { x: number; y: number; z: number };
  /** Camera target (always scene center) */
  cameraTarget: { x: number; y: number; z: number };
  /** Convert canvas coordinates to world */
  canvasToWorld: (canvasX: number, canvasY: number, elevation?: number) => WorldCoordinate;
  /** Convert canvas polygon to world polygon */
  canvasPolygonToWorld: (polygon: Vector2[], elevation?: number) => WorldCoordinate[];
  /** Get building instance matrices */
  getBuildingMatrices: (buildings: Building[], zLevel?: number) => BuildingMatrixParams[];
}

/**
 * Singleton SceneCoordinator instance
 *
 * Note: We use a singleton because SceneCoordinator is stateless
 * (it recomputes everything from the canvas dimensions).
 */
let coordinatorInstance: SceneCoordinator | null = null;

function getCoordinator(): SceneCoordinator {
  if (!coordinatorInstance) {
    coordinatorInstance = new SceneCoordinator();
  }
  return coordinatorInstance;
}

/**
 * Hook for accessing the SceneCoordinator
 *
 * Initializes from canvas dimensions when mapData is available.
 */
export function useSceneCoordinator(): UseSceneCoordinatorReturn {
  const mapData = useCitiesStore(s => s.mapData);

  // Get canvas dimensions from mapData
  const canvasDimensions = useMemo(() => {
    if (!mapData) return null;

    // Calculate bounds from all geometry
    let minX = Infinity,
      maxX = -Infinity;
    let minY = Infinity,
      maxY = -Infinity;

    // Process coastline
    if (mapData.coastline && mapData.coastline.length > 0) {
      for (const point of mapData.coastline) {
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
      }
    }

    // Process roads
    const allRoads = [
      ...(mapData.roads?.main || []),
      ...(mapData.roads?.major || []),
      ...(mapData.roads?.minor || []),
    ];
    for (const road of allRoads) {
      for (const point of road) {
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
      }
    }

    // Process parks
    if (mapData.parks) {
      for (const park of mapData.parks) {
        for (const point of park) {
          minX = Math.min(minX, point.x);
          maxX = Math.max(maxX, point.x);
          minY = Math.min(minY, point.y);
          maxY = Math.max(maxY, point.y);
        }
      }
    }

    // Calculate dimensions with padding
    const padding = 50;
    const width = maxX - minX + padding * 2;
    const height = maxY - minY + padding * 2;

    return {
      width,
      height,
      offsetX: minX - padding,
      offsetY: minY - padding,
    };
  }, [mapData]);

  // Initialize coordinator when dimensions are available
  const coordinatorState = useMemo(() => {
    const coordinator = getCoordinator();

    if (!canvasDimensions) {
      return {
        isInitialized: false,
        bounds: null,
        centerOffset: { x: 0, y: 0 },
        cameraPosition: { x: 0, y: 400, z: 600 },
        cameraTarget: { x: 0, y: 0, z: 0 },
      };
    }

    // Use coastline polygon to initialize (for correct center calculation)
    // Falls back to dimensions if no coastline
    if (mapData?.coastline && mapData.coastline.length > 0) {
      coordinator.initializeFromPolygon(mapData.coastline);
    } else {
      coordinator.initialize(canvasDimensions.width, canvasDimensions.height);
    }

    const bounds = coordinator.getBounds();
    const centerOffset = coordinator.getCenterOffset();
    const cameraPosition = coordinator.getRecommendedCameraPosition();
    const cameraTarget = coordinator.getCameraTarget();

    return {
      isInitialized: true,
      bounds: {
        min: { x: bounds.minX, z: bounds.minZ },
        max: { x: bounds.maxX, z: bounds.maxZ },
        center: { x: bounds.center.x, z: bounds.center.z },
        maxDimension: bounds.maxDimension,
      },
      centerOffset: { x: centerOffset.x, y: centerOffset.y },
      cameraPosition,
      cameraTarget,
    };
  }, [canvasDimensions, mapData?.coastline]);

  // Get coordinator methods
  const coordinator = getCoordinator();

  return {
    isInitialized: coordinatorState.isInitialized,
    bounds: coordinatorState.bounds,
    centerOffset: coordinatorState.centerOffset,
    cameraPosition: coordinatorState.cameraPosition,
    cameraTarget: coordinatorState.cameraTarget,
    canvasToWorld: (canvasX: number, canvasY: number, elevation?: number) =>
      coordinator.canvasToWorld(canvasX, canvasY, elevation),
    canvasPolygonToWorld: (polygon: Vector2[], elevation?: number) =>
      coordinator.canvasPolygonToWorld(
        polygon.map(p => ({ x: p.x, y: p.y })),
        elevation ?? 0,
      ),
    getBuildingMatrices: (buildings: Building[], zLevel?: number) =>
      coordinator.getBuildingMatrices(buildings, zLevel),
  };
}
