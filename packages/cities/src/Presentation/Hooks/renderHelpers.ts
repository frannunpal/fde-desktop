/**
 * Render helpers for Theatre.js and day/night cycle
 *
 * Provides phase-based color lookup and sun elevation to phase mapping.
 * Used by useDayNightCycle and useTheatreRender to compute colors.
 */

import type { DayPhase } from '../../Shared/Types/scene3d';

// ============================================================================
// Phase Colors
// ============================================================================

/**
 * Map sun elevation angle to phase.
 *
 * Elevation is in degrees:
 * - < -6°: night (sun below astronomical twilight)
 * - -6° to 0°: dusk or astronomical-dawn (depends on azimuth direction)
 * - 0° to 6°: golden-hour (morning) or golden-hour-evening (evening)
 * - 6° to 20°: morning or afternoon
 * - 20° to 50°: midday
 * - > 50°: midday (high sun)
 *
 * Azimuth determines morning vs evening:
 * - Azimuth < 180°: sun is east (morning phases)
 * - Azimuth >= 180°: sun is west (evening phases)
 *
 * @param elevation Sun elevation in degrees (-90 to 90)
 * @param azimuth Sun azimuth in degrees (0-360, N=0, E=90, S=180, W=270)
 */
export function elevationToPhase(elevation: number, azimuth: number): DayPhase {
  // Night: sun well below horizon
  if (elevation < -6) {
    return 'night';
  }

  // Twilight zone: sun below horizon but above -6°
  if (elevation < 0) {
    // Determine direction: rising (dawn) or setting (dusk)
    return azimuth < 180 ? 'astronomical-dawn' : 'dusk';
  }

  // Golden hour: sun just above horizon (0-6°)
  if (elevation < 6) {
    return azimuth < 180 ? 'golden-hour' : 'golden-hour-evening';
  }

  // Morning/afternoon: sun low in sky (6-20°)
  if (elevation < 20) {
    return azimuth < 180 ? 'morning' : 'afternoon';
  }

  // Midday: sun high in sky (>20°)
  return 'midday';
}
