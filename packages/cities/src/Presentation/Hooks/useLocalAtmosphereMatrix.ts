/**
 * useLocalAtmosphereMatrix - Hook for local Y-up atmosphere coordinate setup
 *
 * Computes the worldToECEF transformation matrix needed by Takram's
 * <Atmosphere> components for correct solar positioning in a local Y-up scene.
 *
 * @see PLAN-3D-Refinado.md - Issue #3: Takram Atmosphere No Renderiza
 * @see takram-three-geospatial/storybook - NonGeospatial-Story.tsx
 */

import { useMemo } from 'react'
import { Matrix4, Vector3 } from 'three'
import { Ellipsoid, Geodetic, radians } from '@takram/three-geospatial'

/**
 * Return type for the hook
 */
export interface UseLocalAtmosphereMatrixReturn {
  /** Matrix transforming local Y-up coords to ECEF */
  worldToECEFMatrix: Matrix4
  /** Geographic longitude in degrees */
  longitude: number
  /** Geographic latitude in degrees */
  latitude: number
}

/**
 * Hook for local atmosphere coordinate setup
 *
 * This hook calculates the coordinate transformation matrix needed
 * for Takram's atmosphere components to work correctly in a local Y-up scene.
 *
 * For cities-app:
 * - Uses the city's geographic coordinates (lat/lon) to compute the
 *   local North-Up-East frame transformation
 * - The worldToECEFMatrix transforms from scene Y-up to ECEF coordinates
 * - This allows the atmosphere shaders to compute correct sun position
 *
 * @param longitude - Geographic longitude in degrees (default: Sagunto)
 * @param latitude - Geographic latitude in degrees (default: 39.86)
 * @param height - Height above ellipsoid in meters (default: 0)
 */
export function useLocalAtmosphereMatrix(
  longitude: number = -0.26,  // Sagunto, España
  latitude: number = 39.86,
  height: number = 0
): UseLocalAtmosphereMatrixReturn {
  // Calculate worldToECEFMatrix from geographic coordinates
  // Using Ellipsoid.WGS84.getNorthUpEastFrame() as in Takram's demos
  const worldToECEFMatrix = useMemo(() => {
    const matrix = new Matrix4()
    const position = new Vector3()
    const geodetic = new Geodetic()

    // Convert geodetic to ECEF position
    geodetic.set(radians(longitude), radians(latitude), height)
    geodetic.toECEF(position)

    // Get the North-Up-East frame at this position
    // This transforms from local Y-up scene to ECEF coordinates
    Ellipsoid.WGS84.getNorthUpEastFrame(position, matrix)

    return matrix
  }, [longitude, latitude, height])

  return {
    worldToECEFMatrix,
    longitude,
    latitude,
  }
}