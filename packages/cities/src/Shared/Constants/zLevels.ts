/**
 * Z-Level defaults for terrain layering
 *
 * IMPORTANT: These are TEMPORARY placeholder values.
 * Will be redefined during 3D rewrite with proper scale.
 *
 * @see PLAN-3D-Rewrite.md
 */

export const DEFAULT_Z_LEVELS = {
  ground: 0,
  parks: 0.001,
  sea: 0.002,
  river: 0.003,
  minorRoads: 0.004,
  majorRoads: 0.005,
  mainRoads: 0.006,
  buildingsOffset: 0.007,
} as const;

export type ZLevels = typeof DEFAULT_Z_LEVELS;