/**
 * DayNightCycleService
 *
 * Calculates atmosphere parameters based on time of day.
 * Uses linear interpolation between 9 key phase points.
 *
 * This is a pure service with no dependencies on Three.js or React.
 * It can be tested without a browser.
 *
 * @see PLAN-3D-Refinado.md - Section 4: Sistema Day/Night Cycle
 */

import type { DayPhase, AtmosphereParams, AtmospherePreset } from '../../Shared/Types/scene3d'

/**
 * Atmosphere presets at 9 key hours
 *
 * From PLAN-3D-Refinado.md Section 4.1
 */
export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  // Night
  {
    hour: 0,
    phase: 'night',
    turbidity: 18,
    rayleigh: 0.8,
    sunColor: '#4466aa',
    sunIntensity: 0.05,
    hemisphereIntensity: 0.08,
    bloomIntensity: 1.5,
    bloomThreshold: 0.3,
    bloomRadius: 0.8,
    fogColor: '#0a0a15',
    fogDensity: 0.003,
    windowEmissiveColor: '#ffdd88',
    windowEmissiveIntensity: 1.2,
    windowLitFraction: 0.7
  },
  // Astronomical dawn
  {
    hour: 5,
    phase: 'astronomical-dawn',
    turbidity: 16,
    rayleigh: 1.5,
    sunColor: '#4466aa',
    sunIntensity: 0.05,
    hemisphereIntensity: 0.10,
    bloomIntensity: 0.6,
    bloomThreshold: 0.2,
    bloomRadius: 0.5,
    fogColor: '#111122',
    fogDensity: 0.0025,
    windowEmissiveColor: '#ffdd88',
    windowEmissiveIntensity: 0.8,
    windowLitFraction: 0.5
  },
  // Blue hour
  {
    hour: 6,
    phase: 'blue-hour',
    turbidity: 12,
    rayleigh: 5,
    sunColor: '#5566aa',
    sunIntensity: 0.10,
    hemisphereIntensity: 0.15,
    bloomIntensity: 0.8,
    bloomThreshold: 0.15,
    bloomRadius: 0.6,
    fogColor: '#1a1a2a',
    fogDensity: 0.002,
    windowEmissiveColor: '#ffdd88',
    windowEmissiveIntensity: 0.5,
    windowLitFraction: 0.3
  },
  // Golden hour (morning)
  {
    hour: 7,
    phase: 'golden-hour',
    turbidity: 6,
    rayleigh: 3.5,
    sunColor: '#ff9944',
    sunIntensity: 0.60,
    hemisphereIntensity: 0.25,
    bloomIntensity: 0.4,
    bloomThreshold: 0.2,
    bloomRadius: 0.4,
    fogColor: '#886644',
    fogDensity: 0.001,
    windowEmissiveColor: '#ffdd88',
    windowEmissiveIntensity: 0.2,
    windowLitFraction: 0.15
  },
  // Morning
  {
    hour: 9,
    phase: 'morning',
    turbidity: 3,
    rayleigh: 2.5,
    sunColor: '#ffeecc',
    sunIntensity: 1.00,
    hemisphereIntensity: 0.35,
    bloomIntensity: 0.2,
    bloomThreshold: 0.1,
    bloomRadius: 0.3,
    fogColor: '#bbccdd',
    fogDensity: 0.0008,
    windowEmissiveColor: '#000000',
    windowEmissiveIntensity: 0,
    windowLitFraction: 0
  },
  // Midday
  {
    hour: 13,
    phase: 'midday',
    turbidity: 2,
    rayleigh: 2,
    sunColor: '#ffffff',
    sunIntensity: 1.50,
    hemisphereIntensity: 0.40,
    bloomIntensity: 0.05,
    bloomThreshold: 0.05,
    bloomRadius: 0.2,
    fogColor: '#aabbee',
    fogDensity: 0.0005,
    windowEmissiveColor: '#000000',
    windowEmissiveIntensity: 0,
    windowLitFraction: 0
  },
  // Afternoon
  {
    hour: 17,
    phase: 'afternoon',
    turbidity: 3,
    rayleigh: 2.5,
    sunColor: '#ffeecc',
    sunIntensity: 1.00,
    hemisphereIntensity: 0.35,
    bloomIntensity: 0.2,
    bloomThreshold: 0.1,
    bloomRadius: 0.3,
    fogColor: '#bbccdd',
    fogDensity: 0.0008,
    windowEmissiveColor: '#000000',
    windowEmissiveIntensity: 0,
    windowLitFraction: 0
  },
  // Golden hour (evening)
  {
    hour: 19,
    phase: 'golden-hour-evening',
    turbidity: 6,
    rayleigh: 3.5,
    sunColor: '#ff9944',
    sunIntensity: 0.60,
    hemisphereIntensity: 0.25,
    bloomIntensity: 0.4,
    bloomThreshold: 0.2,
    bloomRadius: 0.4,
    fogColor: '#886644',
    fogDensity: 0.001,
    windowEmissiveColor: '#ffdd88',
    windowEmissiveIntensity: 0.2,
    windowLitFraction: 0.15
  },
  // Dusk
  {
    hour: 20,
    phase: 'dusk',
    turbidity: 14,
    rayleigh: 5,
    sunColor: '#5566aa',
    sunIntensity: 0.10,
    hemisphereIntensity: 0.15,
    bloomIntensity: 0.8,
    bloomThreshold: 0.15,
    bloomRadius: 0.6,
    fogColor: '#554433',
    fogDensity: 0.0015,
    windowEmissiveColor: '#ffdd88',
    windowEmissiveIntensity: 0.5,
    windowLitFraction: 0.3
  }
]

/**
 * Day phases for display purposes
 */
export const PHASE_INFO: Record<DayPhase, { label: string; isDay: boolean }> = {
  'night': { label: 'Night', isDay: false },
  'astronomical-dawn': { label: 'Astronomical Dawn', isDay: false },
  'blue-hour': { label: 'Blue Hour', isDay: false },
  'golden-hour': { label: 'Golden Hour', isDay: true },
  'morning': { label: 'Morning', isDay: true },
  'midday': { label: 'Midday', isDay: true },
  'afternoon': { label: 'Afternoon', isDay: true },
  'golden-hour-evening': { label: 'Golden Hour', isDay: true },
  'dusk': { label: 'Dusk', isDay: false }
}

/**
 * DayNightCycleService
 *
 * Pure function service for calculating atmosphere parameters.
 */
export class DayNightCycleService {
  /**
   * Get atmosphere parameters for a given time of day
   *
   * @param timeOfDay - Hour of day (0-24, can have decimals)
   * @returns Interpolated atmosphere parameters
   */
  static getAtmosphereParams(timeOfDay: number): AtmosphereParams {
    // Normalize time to 0-24 range
    const hour = ((timeOfDay % 24) + 24) % 24

    // Find the two presets to interpolate between
    const { preset1, preset2, t } = this.findInterpolationPresets(hour)

    // Interpolate all values
    return this.interpolateAtmosphere(preset1, preset2, t)
  }

  /**
   * Get the current day phase
   */
  static getDayPhase(timeOfDay: number): DayPhase {
    const hour = ((timeOfDay % 24) + 24) % 24
    const { preset1 } = this.findInterpolationPresets(hour)
    return preset1.phase
  }

  /**
   * Check if it's currently day (sun above horizon)
   */
  static isDay(timeOfDay: number): boolean {
    const phase = this.getDayPhase(timeOfDay)
    return PHASE_INFO[phase].isDay
  }

  /**
   * Get window light intensity for buildings
   */
  static getWindowLightIntensity(timeOfDay: number): number {
    const params = this.getAtmosphereParams(timeOfDay)
    return params.windowEmissiveIntensity * params.windowLitFraction
  }

  /**
   * Find the two presets to interpolate between
   */
  private static findInterpolationPresets(hour: number): {
    preset1: AtmospherePreset
    preset2: AtmospherePreset
    t: number
  } {
    // Handle wrap-around for night (0 wraps to 24)
    const sortedPresets = [...ATMOSPHERE_PRESETS].sort((a, b) => a.hour - b.hour)

    // Find surrounding presets
    let preset1 = sortedPresets[sortedPresets.length - 1] // Default to last (night)
    let preset2 = sortedPresets[0] // Default to first

    for (let i = 0; i < sortedPresets.length; i++) {
      if (sortedPresets[i].hour <= hour) {
        preset1 = sortedPresets[i]
        preset2 = sortedPresets[(i + 1) % sortedPresets.length]
      }
    }

    // Calculate interpolation factor
    let hour1 = preset1.hour
    let hour2 = preset2.hour

    // Handle wrap-around
    if (hour2 <= hour1) {
      hour2 += 24
    }
    if (hour < hour1) {
      hour += 24
    }

    const duration = hour2 - hour1
    const elapsed = hour - hour1
    const t = duration > 0 ? elapsed / duration : 0

    return { preset1, preset2, t }
  }

  /**
   * Interpolate between two atmosphere presets
   */
  private static interpolateAtmosphere(
    p1: AtmospherePreset,
    p2: AtmospherePreset,
    t: number
  ): AtmosphereParams {
    return {
      phase: p1.phase,
      turbidity: this.lerp(p1.turbidity, p2.turbidity, t),
      rayleigh: this.lerp(p1.rayleigh, p2.rayleigh, t),
      sunColor: this.lerpColor(p1.sunColor, p2.sunColor, t),
      sunIntensity: this.lerp(p1.sunIntensity, p2.sunIntensity, t),
      hemisphereIntensity: this.lerp(p1.hemisphereIntensity, p2.hemisphereIntensity, t),
      skyColor: this.lerpColor(
        this.getSkyColor(p1.phase),
        this.getSkyColor(p2.phase),
        t
      ),
      groundColor: this.lerpColor(
        this.getGroundColor(p1.phase),
        this.getGroundColor(p2.phase),
        t
      ),
      bloomIntensity: this.lerp(p1.bloomIntensity, p2.bloomIntensity, t),
      bloomThreshold: this.lerp(p1.bloomThreshold, p2.bloomThreshold, t),
      bloomRadius: this.lerp(p1.bloomRadius, p2.bloomRadius, t),
      fogColor: this.lerpColor(p1.fogColor, p2.fogColor, t),
      fogDensity: this.lerp(p1.fogDensity, p2.fogDensity, t),
      fogNear: 50,  // Fixed for linear fog (not used in FogExp2)
      fogFar: 800,  // Fixed for linear fog (not used in FogExp2)
      windowEmissiveColor: this.lerpColor(p1.windowEmissiveColor, p2.windowEmissiveColor, t),
      windowEmissiveIntensity: this.lerp(p1.windowEmissiveIntensity, p2.windowEmissiveIntensity, t),
      windowLitFraction: this.lerp(p1.windowLitFraction, p2.windowLitFraction, t)
    }
  }

  /**
   * Get sky color for hemisphere light by phase
   */
  private static getSkyColor(phase: DayPhase): string {
    const colors: Record<DayPhase, string> = {
      'night': '#112233',
      'astronomical-dawn': '#112233',
      'blue-hour': '#334477',
      'golden-hour': '#ffbb77',
      'morning': '#aabbcc',
      'midday': '#87CEEB',
      'afternoon': '#aabbcc',
      'golden-hour-evening': '#ffbb77',
      'dusk': '#554466'
    }
    return colors[phase]
  }

  /**
   * Get ground color for hemisphere light by phase
   */
  private static getGroundColor(phase: DayPhase): string {
    const colors: Record<DayPhase, string> = {
      'night': '#050510',
      'astronomical-dawn': '#050510',
      'blue-hour': '#111122',
      'golden-hour': '#362312',
      'morning': '#362312',
      'midday': '#362312',
      'afternoon': '#362312',
      'golden-hour-evening': '#362312',
      'dusk': '#221122'
    }
    return colors[phase]
  }

  /**
   * Linear interpolation
   */
  private static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }

  /**
   * Hex color interpolation
   */
  private static lerpColor(c1: string, c2: string, t: number): string {
    const rgb1 = this.hexToRgb(c1)
    const rgb2 = this.hexToRgb(c2)

    const r = Math.round(this.lerp(rgb1.r, rgb2.r, t))
    const g = Math.round(this.lerp(rgb1.g, rgb2.g, t))
    const b = Math.round(this.lerp(rgb1.b, rgb2.b, t))

    return this.rgbToHex(r, g, b)
  }

  /**
   * Parse hex color to RGB
   */
  private static hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    if (!result) {
      return { r: 0, g: 0, b: 0 }
    }
    return {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    }
  }

  /**
   * RGB to hex color
   */
  private static rgbToHex(r: number, g: number, b: number): string {
    const toHex = (n: number) => {
      const clamped = Math.max(0, Math.min(255, n))
      return clamped.toString(16).padStart(2, '0')
    }
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`
  }
}