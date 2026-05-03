/**
 * DayNightCycleService
 *
 * Pure service — no Three.js, no React. Maps timeOfDay (0-24) to AtmosphereParams
 * by interpolating between 9 keyframe presets with easeInOutCubic easing.
 */

import type { AtmosphereParams, AtmospherePreset, DayPhase } from '../../Shared/Types/scene3d';

// ============================================================================
// Keyframe Presets
// ============================================================================

// mieCoefficient: aerosol/haze density (day 0.005 → sunset 0.02 → night 0)
// mieDirectionalG: solar halo focus (day 0.8 sharp → night 0.6 diffuse, large at sunset)
export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  {
    hour: 0,
    phase: 'night',
    turbidity: 20,
    rayleigh: 0.5,
    mieCoefficient: 0.0,
    mieDirectionalG: 0.6,
    sunColor: '#4466aa',
    sunIntensity: 0.05,
    hemisphereIntensity: 0.08,
    bloomIntensity: 1.5,
    bloomThreshold: 0.6,
    bloomRadius: 0.8,
    vignetteIntensity: 0.6,
    fogColor: '#111122',
    fogDensity: 0.005,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 2.0,
    windowLitFraction: 0.7,
  },
  {
    hour: 5,
    phase: 'astronomical-dawn',
    turbidity: 18,
    rayleigh: 1.0,
    mieCoefficient: 0.002,
    mieDirectionalG: 0.65,
    sunColor: '#334488',
    sunIntensity: 0.0,
    hemisphereIntensity: 0.1,
    bloomIntensity: 1.2,
    bloomThreshold: 0.65,
    bloomRadius: 0.7,
    vignetteIntensity: 0.55,
    fogColor: '#1a1a33',
    fogDensity: 0.004,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 1.8,
    windowLitFraction: 0.65,
  },
  {
    hour: 6,
    phase: 'blue-hour',
    turbidity: 12,
    rayleigh: 3.0,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.7,
    sunColor: '#5566aa',
    sunIntensity: 0.1,
    hemisphereIntensity: 0.15,
    bloomIntensity: 0.8,
    bloomThreshold: 0.7,
    bloomRadius: 0.6,
    vignetteIntensity: 0.45,
    fogColor: '#223344',
    fogDensity: 0.003,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 1.2,
    windowLitFraction: 0.5,
  },
  {
    hour: 7,
    phase: 'golden-hour',
    turbidity: 8,
    rayleigh: 4.0,
    mieCoefficient: 0.02,
    mieDirectionalG: 0.75,
    sunColor: '#ff9944',
    sunIntensity: 0.6,
    hemisphereIntensity: 0.22,
    bloomIntensity: 0.4,
    bloomThreshold: 0.8,
    bloomRadius: 0.5,
    vignetteIntensity: 0.35,
    fogColor: '#ffbb77',
    fogDensity: 0.001,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 0.4,
    windowLitFraction: 0.15,
  },
  {
    hour: 9,
    phase: 'morning',
    turbidity: 4,
    rayleigh: 3.0,
    mieCoefficient: 0.008,
    mieDirectionalG: 0.78,
    sunColor: '#fff4e5',
    sunIntensity: 1.2,
    hemisphereIntensity: 0.3,
    bloomIntensity: 0.3,
    bloomThreshold: 0.85,
    bloomRadius: 0.4,
    vignetteIntensity: 0.25,
    fogColor: '#ddeeff',
    fogDensity: 0.0007,
    windowEmissiveColor: '#ffffff',
    windowEmissiveIntensity: 0.0,
    windowLitFraction: 0.0,
  },
  {
    hour: 12,
    phase: 'midday',
    turbidity: 3,
    rayleigh: 2.0,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.8,
    sunColor: '#ffffff',
    sunIntensity: 1.5,
    hemisphereIntensity: 0.35,
    bloomIntensity: 0.2,
    bloomThreshold: 0.9,
    bloomRadius: 0.3,
    vignetteIntensity: 0.2,
    fogColor: '#ffffff',
    fogDensity: 0.0005,
    windowEmissiveColor: '#ffffff',
    windowEmissiveIntensity: 0.0,
    windowLitFraction: 0.0,
  },
  {
    hour: 17,
    phase: 'afternoon',
    turbidity: 4,
    rayleigh: 3.0,
    mieCoefficient: 0.008,
    mieDirectionalG: 0.78,
    sunColor: '#fff4e5',
    sunIntensity: 1.1,
    hemisphereIntensity: 0.3,
    bloomIntensity: 0.3,
    bloomThreshold: 0.85,
    bloomRadius: 0.4,
    vignetteIntensity: 0.25,
    fogColor: '#eeddcc',
    fogDensity: 0.0007,
    windowEmissiveColor: '#ffffff',
    windowEmissiveIntensity: 0.0,
    windowLitFraction: 0.0,
  },
  {
    hour: 19,
    phase: 'golden-hour-evening',
    turbidity: 8,
    rayleigh: 4.0,
    mieCoefficient: 0.02,
    mieDirectionalG: 0.75,
    sunColor: '#ff9944',
    sunIntensity: 0.6,
    hemisphereIntensity: 0.22,
    bloomIntensity: 0.5,
    bloomThreshold: 0.75,
    bloomRadius: 0.5,
    vignetteIntensity: 0.35,
    fogColor: '#ffaa66',
    fogDensity: 0.0012,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 0.5,
    windowLitFraction: 0.2,
  },
  {
    hour: 20,
    phase: 'dusk',
    turbidity: 15,
    rayleigh: 2.0,
    mieCoefficient: 0.003,
    mieDirectionalG: 0.65,
    sunColor: '#5566aa',
    sunIntensity: 0.1,
    hemisphereIntensity: 0.12,
    bloomIntensity: 1.0,
    bloomThreshold: 0.65,
    bloomRadius: 0.7,
    vignetteIntensity: 0.5,
    fogColor: '#1a1533',
    fogDensity: 0.003,
    windowEmissiveColor: '#ffcc88',
    windowEmissiveIntensity: 1.0,
    windowLitFraction: 0.4,
  },
];

// Names for sky/ground hemisphere colors per phase (not in presets to keep them small)
const HEMISPHERE_COLORS: Record<DayPhase, { skyColor: string; groundColor: string }> = {
  'night':               { skyColor: '#223344', groundColor: '#362312' },
  'astronomical-dawn':   { skyColor: '#2a3355', groundColor: '#362312' },
  'blue-hour':           { skyColor: '#334466', groundColor: '#362312' },
  'golden-hour':         { skyColor: '#7799dd', groundColor: '#5a3820' },
  'morning':             { skyColor: '#99bbdd', groundColor: '#5a4030' },
  'midday':              { skyColor: '#87ceeb', groundColor: '#5a4030' },
  'afternoon':           { skyColor: '#99bbdd', groundColor: '#5a4030' },
  'golden-hour-evening': { skyColor: '#7799dd', groundColor: '#5a3820' },
  'dusk':                { skyColor: '#334466', groundColor: '#362312' },
};

// ============================================================================
// Phase info for external consumers
// ============================================================================

export const PHASE_INFO: Record<DayPhase, { label: string; isDay: boolean }> = {
  'night':               { label: 'Noche',          isDay: false },
  'astronomical-dawn':   { label: 'Alba',            isDay: false },
  'blue-hour':           { label: 'Hora azul',       isDay: false },
  'golden-hour':         { label: 'Hora dorada',     isDay: true  },
  'morning':             { label: 'Mañana',          isDay: true  },
  'midday':              { label: 'Mediodía',        isDay: true  },
  'afternoon':           { label: 'Tarde',           isDay: true  },
  'golden-hour-evening': { label: 'Hora dorada eve', isDay: true  },
  'dusk':                { label: 'Ocaso',           isDay: false },
};

// ============================================================================
// Interpolation helpers
// ============================================================================

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(lerp(ar, br, t), lerp(ag, bg, t), lerp(ab, bb, t));
}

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
      turbidity: lerp(prev.turbidity, next.turbidity, t),
      rayleigh: lerp(prev.rayleigh, next.rayleigh, t),
      mieCoefficient: lerp(prev.mieCoefficient, next.mieCoefficient, t),
      mieDirectionalG: lerp(prev.mieDirectionalG, next.mieDirectionalG, t),
      sunColor: lerpColor(prev.sunColor, next.sunColor, t),
      sunIntensity: lerp(prev.sunIntensity, next.sunIntensity, t),
      skyColor: lerpColor(prevHemi.skyColor, nextHemi.skyColor, t),
      groundColor: lerpColor(prevHemi.groundColor, nextHemi.groundColor, t),
      hemisphereIntensity: lerp(prev.hemisphereIntensity, next.hemisphereIntensity, t),
      bloomIntensity: lerp(prev.bloomIntensity, next.bloomIntensity, t),
      bloomThreshold: lerp(prev.bloomThreshold, next.bloomThreshold, t),
      bloomRadius: lerp(prev.bloomRadius, next.bloomRadius, t),
      vignetteIntensity: lerp(prev.vignetteIntensity, next.vignetteIntensity, t),
      fogColor: lerpColor(prev.fogColor, next.fogColor, t),
      fogDensity: lerp(prev.fogDensity, next.fogDensity, t),
      fogNear: 50,
      fogFar: 800,
      windowEmissiveColor: lerpColor(prev.windowEmissiveColor, next.windowEmissiveColor, t),
      windowEmissiveIntensity: lerp(prev.windowEmissiveIntensity, next.windowEmissiveIntensity, t),
      windowLitFraction: lerp(prev.windowLitFraction, next.windowLitFraction, t),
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
