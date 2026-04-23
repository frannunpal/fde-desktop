/**
 * Z-layer defaults for 3D terrain rendering.
 * Order guarantees: ground < parks < sea < river < minorRoads < majorRoads < mainRoads < buildingsOffset
 * Prevents z-fighting between terrain layers.
 */
export const DEFAULT_Z_LEVELS = {
  ground: -0.5,
  parks: 0.5,
  sea: 1.0,
  river: 1.5,
  minorRoads: 2.0,
  majorRoads: 2.5,
  mainRoads: 3.0,
  buildingsOffset: 3.5,
} as const;
