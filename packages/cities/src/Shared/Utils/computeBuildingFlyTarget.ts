/**
 * computeBuildingFlyTarget
 *
 * Pure function that computes the optimal fly-to camera target for a building.
 * Calculates polygon centroid from geographic coordinates and optimal zoom
 * based on building height.
 *
 * No side effects, no randomness — deterministic output.
 * Replaces duplicate flyTo logic previously inline in sceneElementSchemas.ts
 * and useCitiesInteractions.ts.
 */
import type { ViewState } from '../Types/viewState';

export interface CurrentViewState {
  /** Current camera bearing to preserve */
  bearing: number;
}

/**
 * Compute the fly-to target for a building.
 *
 * @param coordinates - Polygon vertices as geographic [longitude, latitude] pairs
 * @param height - Building height in meters
 * @param currentViewState - Current camera state (bearing to preserve)
 * @returns ViewState with centroid position and height-aware zoom
 */
export function computeBuildingFlyTarget(
  coordinates: [number, number][],
  height: number,
  currentViewState: CurrentViewState,
): ViewState {
  const n = coordinates.length;

  if (n === 0) {
    return {
      longitude: 0,
      latitude: 0,
      zoom: 15,
      pitch: 60,
      bearing: currentViewState.bearing,
    };
  }

  // Compute centroid
  let lonSum = 0;
  let latSum = 0;
  for (const [lon, lat] of coordinates) {
    lonSum += lon;
    latSum += lat;
  }

  // Optimal zoom based on building height.
  // Taller buildings need lower zoom (see more context).
  // Base 17 adjusted by log2(height/20) * 0.4, clamped to [15, 18].
  const zoom = Math.max(
    15,
    Math.min(18, 17 - Math.log2(Math.max(1, height / 20)) * 0.4),
  );

  return {
    longitude: lonSum / n,
    latitude: latSum / n,
    zoom,
    pitch: 60,
    bearing: currentViewState.bearing,
  };
}
