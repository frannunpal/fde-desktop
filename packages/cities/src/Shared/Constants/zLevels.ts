/**
 * Z-Level defaults for terrain layering
 *
 * These values prevent z-fighting in 3D rendering.
 * With cities of ~600-800 units, buildings would visibly float
 * with larger values. Z-fighting is avoided with 0.001-0.01 separations.
 *
 * @see PLAN-3D-Refinado.md - Section 2: Z-Levels Correctos
 */

export const DEFAULT_Z_LEVELS = {
  ground: 0,          // Base exacta
  parks: 0.001,       // Apenas sobre ground
  sea: 0.002,        // Ligeramente arriba (water plane)
  river: 0.003,      // Encima de sea si se solapan
  minorRoads: 0.004,
  majorRoads: 0.005,
  mainRoads: 0.006,
  buildingsOffset: 0.01,  // Base de edificios
} as const;

export type ZLevels = typeof DEFAULT_Z_LEVELS;