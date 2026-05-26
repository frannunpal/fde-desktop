/**
 * DayNightCycleService
 *
 * Pure service — no Three.js, no React. Maps timeOfDay (0-24) to AtmosphereParams
 * by interpolating between 9 keyframe presets with easeInOutCubic easing.
 */

import type { AtmosphereParams, AtmospherePreset, DayPhase } from '../../Shared/Types/scene3d';
import { easeInOutCubic, lerp } from '../../Shared/Utils/mathUtils';
import { lerpColor } from '../../Shared/Utils/colorUtils';

// ============================================================================
// Keyframe Presets
// ============================================================================

export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  {
    hour: 0,
    phase: 'night',
    sunColor: '#223344',
    sunIntensity: 0.0,
    hemisphereIntensity: 0.05,
    bloomIntensity: 1.5,
    bloomThreshold: 0.6,
    bloomRadius: 0.8,
    vignetteIntensity: 0.6,
    toneMappingExposure: 0.5,
    toneMappingWhitePoint: 4.0,
    fogColor: '#080814',
    fogDensity: 0.003,
    fogNear: 150,
    fogFar: 1200,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 2.0,
    windowLitFraction: 0.7,
    skyTurbidity: 15,
    skyRayleigh: 0.5,
  },
  {
    hour: 5,
    phase: 'astronomical-dawn',
    sunColor: '#1a2244',
    sunIntensity: 0.0,
    hemisphereIntensity: 0.06,
    bloomIntensity: 1.0,
    bloomThreshold: 0.65,
    bloomRadius: 0.6,
    vignetteIntensity: 0.6,
    toneMappingExposure: 0.55,
    toneMappingWhitePoint: 4.0,
    fogColor: '#0a0a18',
    fogDensity: 0.002,
    fogNear: 120,
    fogFar: 1000,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 1.8,
    windowLitFraction: 0.65,
    skyTurbidity: 15,
    skyRayleigh: 0.5,
  },
  {
    hour: 6,
    phase: 'blue-hour',
    sunColor: '#4455aa',
    sunIntensity: 0.1,
    hemisphereIntensity: 0.12,
    bloomIntensity: 0.6,
    bloomThreshold: 0.7,
    bloomRadius: 0.5,
    vignetteIntensity: 0.5,
    toneMappingExposure: 0.85,
    toneMappingWhitePoint: 4.0,
    fogColor: '#0d1228',
    fogDensity: 0.0018,
    fogNear: 80,
    fogFar: 700,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 1.4,
    windowLitFraction: 0.4,
    skyTurbidity: 12,
    skyRayleigh: 1.5,
  },
  {
    hour: 7,
    phase: 'golden-hour',
    sunColor: '#ff9944',
    sunIntensity: 0.6,
    hemisphereIntensity: 0.22,
    bloomIntensity: 0.4,
    bloomThreshold: 0.8,
    bloomRadius: 0.5,
    vignetteIntensity: 0.35,
    toneMappingExposure: 0.95,
    toneMappingWhitePoint: 5.0,
    fogColor: '#ffbb77',
    fogDensity: 0.001,
    fogNear: 60,
    fogFar: 600,
    windowEmissiveColor: '#ffaa55',
    windowEmissiveIntensity: 0.4,
    windowLitFraction: 0.15,
    skyTurbidity: 12,
    skyRayleigh: 3.0,
  },
  {
    hour: 9,
    phase: 'morning',
    sunColor: '#fff4e5',
    sunIntensity: 1.2,
    hemisphereIntensity: 0.3,
    bloomIntensity: 0.3,
    bloomThreshold: 0.85,
    bloomRadius: 0.4,
    vignetteIntensity: 0.25,
    toneMappingExposure: 1.0,
    toneMappingWhitePoint: 4.0,
    fogColor: '#cce5ff',
    fogDensity: 0.0003,
    fogNear: 100,
    fogFar: 1500,
    windowEmissiveColor: '#ffffff',
    windowEmissiveIntensity: 0.0,
    windowLitFraction: 0.0,
    skyTurbidity: 4,
    skyRayleigh: 1.5,
  },
  {
    hour: 12,
    phase: 'midday',
    sunColor: '#ffffff',
    sunIntensity: 1.5,
    hemisphereIntensity: 0.35,
    bloomIntensity: 0.2,
    bloomThreshold: 0.9,
    bloomRadius: 0.3,
    vignetteIntensity: 0.2,
    toneMappingExposure: 1.0,
    toneMappingWhitePoint: 4.0,
    fogColor: '#aaddff',
    fogDensity: 0.0001,
    fogNear: 200,
    fogFar: 3000,
    windowEmissiveColor: '#ffffff',
    windowEmissiveIntensity: 0.0,
    windowLitFraction: 0.0,
    skyTurbidity: 2,
    skyRayleigh: 1.0,
  },
  {
    hour: 17,
    phase: 'afternoon',
    sunColor: '#fff4e5',
    sunIntensity: 1.1,
    hemisphereIntensity: 0.3,
    bloomIntensity: 0.3,
    bloomThreshold: 0.85,
    bloomRadius: 0.4,
    vignetteIntensity: 0.25,
    toneMappingExposure: 1.0,
    toneMappingWhitePoint: 4.0,
    fogColor: '#dde8f5',
    fogDensity: 0.0003,
    fogNear: 100,
    fogFar: 1500,
    windowEmissiveColor: '#ffffff',
    windowEmissiveIntensity: 0.0,
    windowLitFraction: 0.0,
    skyTurbidity: 4,
    skyRayleigh: 1.5,
  },
  {
    hour: 19,
    phase: 'golden-hour-evening',
    sunColor: '#ff9944',
    sunIntensity: 0.6,
    hemisphereIntensity: 0.22,
    bloomIntensity: 0.5,
    bloomThreshold: 0.75,
    bloomRadius: 0.5,
    vignetteIntensity: 0.35,
    toneMappingExposure: 0.95,
    toneMappingWhitePoint: 5.0,
    fogColor: '#ffaa66',
    fogDensity: 0.001,
    fogNear: 60,
    fogFar: 600,
    windowEmissiveColor: '#ffaa55',
    windowEmissiveIntensity: 0.5,
    windowLitFraction: 0.2,
    skyTurbidity: 12,
    skyRayleigh: 3.0,
  },
  {
    hour: 20,
    phase: 'dusk',
    sunColor: '#334466',
    sunIntensity: 0.05,
    hemisphereIntensity: 0.08,
    bloomIntensity: 1.0,
    bloomThreshold: 0.65,
    bloomRadius: 0.7,
    vignetteIntensity: 0.5,
    toneMappingExposure: 0.85,
    toneMappingWhitePoint: 4.0,
    fogColor: '#12082a',
    fogDensity: 0.002,
    fogNear: 100,
    fogFar: 900,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 1.0,
    windowLitFraction: 0.4,
    skyTurbidity: 15,
    skyRayleigh: 0.8,
  },
];

// Names for sky/ground hemisphere colors per phase (not in presets to keep them small)
const HEMISPHERE_COLORS: Record<DayPhase, { skyColor: string; groundColor: string }> = {
  night: { skyColor: '#223344', groundColor: '#362312' },
  'astronomical-dawn': { skyColor: '#2a3355', groundColor: '#362312' },
  'blue-hour': { skyColor: '#334466', groundColor: '#362312' },
  'golden-hour': { skyColor: '#7799dd', groundColor: '#5a3820' },
  morning: { skyColor: '#99bbdd', groundColor: '#5a4030' },
  midday: { skyColor: '#87ceeb', groundColor: '#5a4030' },
  afternoon: { skyColor: '#99bbdd', groundColor: '#5a4030' },
  'golden-hour-evening': { skyColor: '#7799dd', groundColor: '#5a3820' },
  dusk: { skyColor: '#334466', groundColor: '#362312' },
};

// ============================================================================
// Phase info for external consumers
// ============================================================================

export const PHASE_INFO: Record<DayPhase, { label: string; isDay: boolean }> = {
  night: { label: 'Noche', isDay: false },
  'astronomical-dawn': { label: 'Alba', isDay: false },
  'blue-hour': { label: 'Hora azul', isDay: false },
  'golden-hour': { label: 'Hora dorada', isDay: true },
  morning: { label: 'Mañana', isDay: true },
  midday: { label: 'Mediodía', isDay: true },
  afternoon: { label: 'Tarde', isDay: true },
  'golden-hour-evening': { label: 'Hora dorada eve', isDay: true },
  dusk: { label: 'Ocaso', isDay: false },
};

// ============================================================================
// Interpolation helpers
// ============================================================================

// ============================================================================
// Service
// ============================================================================

export class DayNightCycleService {
  /**
   * Get interpolated atmosphere params for a given hour (0-24).
   * Hour wraps: 24 == 0, values outside [0,24) are normalized.
   */
  static getAtmosphereParams(timeOfDay: number): AtmosphereParams {
    // Normalize to [0, 24)
    const hour = ((timeOfDay % 24) + 24) % 24;

    const presets = ATMOSPHERE_PRESETS;
    const n = presets.length;

    // Find surrounding keyframes with wrap-around
    let prevIdx = n - 1;
    let nextIdx = 0;
    for (let i = 0; i < n - 1; i++) {
      if (hour >= presets[i].hour && hour < presets[i + 1].hour) {
        prevIdx = i;
        nextIdx = i + 1;
        break;
      }
    }

    const prev = presets[prevIdx];
    const next = presets[nextIdx];

    // Handle wrap-around (e.g., hour=23, prev=hour20, next=hour0)
    const prevHour = prev.hour;
    let nextHour = next.hour;
    if (nextHour <= prevHour) nextHour += 24;
    const hourNorm = hour < prevHour ? hour + 24 : hour;

    const raw = (hourNorm - prevHour) / (nextHour - prevHour);
    const t = easeInOutCubic(raw);

    // Interpolate sky/ground colors by blending between prev and next phase colors
    const prevHemi = HEMISPHERE_COLORS[prev.phase];
    const nextHemi = HEMISPHERE_COLORS[next.phase];

    return {
      phase: raw < 0.5 ? prev.phase : next.phase,
      sunColor: lerpColor(prev.sunColor, next.sunColor, t),
      sunIntensity: lerp(prev.sunIntensity, next.sunIntensity, t),
      skyColor: lerpColor(prevHemi.skyColor, nextHemi.skyColor, t),
      groundColor: lerpColor(prevHemi.groundColor, nextHemi.groundColor, t),
      hemisphereIntensity: lerp(prev.hemisphereIntensity, next.hemisphereIntensity, t),
      bloomIntensity: lerp(prev.bloomIntensity, next.bloomIntensity, t),
      bloomThreshold: lerp(prev.bloomThreshold, next.bloomThreshold, t),
      bloomRadius: lerp(prev.bloomRadius, next.bloomRadius, t),
      vignetteIntensity: lerp(prev.vignetteIntensity, next.vignetteIntensity, t),
      toneMappingExposure: lerp(prev.toneMappingExposure, next.toneMappingExposure, t),
      toneMappingWhitePoint: lerp(prev.toneMappingWhitePoint, next.toneMappingWhitePoint, t),
      fogColor: lerpColor(prev.fogColor, next.fogColor, t),
      fogDensity: lerp(prev.fogDensity, next.fogDensity, t),
      fogNear: lerp(prev.fogNear, next.fogNear, t),
      fogFar: lerp(prev.fogFar, next.fogFar, t),
      windowEmissiveColor: lerpColor(prev.windowEmissiveColor, next.windowEmissiveColor, t),
      windowEmissiveIntensity: lerp(prev.windowEmissiveIntensity, next.windowEmissiveIntensity, t),
      windowLitFraction: lerp(prev.windowLitFraction, next.windowLitFraction, t),
      skyTurbidity: lerp(prev.skyTurbidity, next.skyTurbidity, t),
      skyRayleigh: lerp(prev.skyRayleigh, next.skyRayleigh, t),
    };
  }

  /**
   * Get the day phase name for a given hour.
   */
  static getPhase(timeOfDay: number): DayPhase {
    return this.getAtmosphereParams(timeOfDay).phase;
  }

  /**
   * True if the sun is below the horizon (stars should be visible).
   */
  static isSunBelowHorizon(timeOfDay: number): boolean {
    const hour = ((timeOfDay % 24) + 24) % 24;
    return hour < 6.5 || hour >= 19.5;
  }

  /**
   * True if it's considered night (very dark, city lights fully on).
   */
  static isNightTime(timeOfDay: number): boolean {
    const hour = ((timeOfDay % 24) + 24) % 24;
    return hour < 6 || hour >= 20;
  }
}
