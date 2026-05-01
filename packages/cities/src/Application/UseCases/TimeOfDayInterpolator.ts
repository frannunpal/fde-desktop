/**
 * TimeOfDayInterpolator - Smooth interpolation between visual presets
 *
 * Provides interpolated visual parameters for sky, lighting, fog,
 * and post-processing based on time of day.
 *
 * @see docs/plans/2026-05-01-cities-3d-lighting.md - FASE 2
 */

import { TIME_OF_DAY_PRESETS, type TimeOfDayPreset } from '../../Shared/Constants/dayNightPresets';

export interface InterpolatedConfig {
  // Sky parameters
  skyTurbidity: number;
  skyRayleigh: number;
  skyMieCoefficient: number;
  skyMieDirectionalG: number;

  // Light parameters
  sunColor: [number, number, number];
  sunIntensity: number;
  ambientColor: [number, number, number];
  ambientIntensity: number;

  // Fog parameters
  fogDensity: number;
  fogColor: [number, number, number];

  // Post-processing
  bloomIntensity: number;
  bloomThreshold: number;
  exposure: number;

  // Stars
  starsOpacity: number;

  // Hemisphere light
  skyLightColor: [number, number, number];
  groundLightColor: [number, number, number];
}

export class TimeOfDayInterpolator {
  private static presets = TIME_OF_DAY_PRESETS;

  /**
   * Get interpolated config for a specific hour
   */
  static getConfigForHour(hour: number): InterpolatedConfig {
    // Find adjacent presets
    let prev = this.presets[this.presets.length - 1];
    let next = this.presets[0];

    for (let i = 0; i < this.presets.length; i++) {
      if (this.presets[i].hour > hour) {
        next = this.presets[i];
        prev = i === 0 ? this.presets[this.presets.length - 1] : this.presets[i - 1];
        break;
      }
    }

    // Handle wrap-around at midnight
    if (hour < this.presets[0].hour) {
      prev = this.presets[this.presets.length - 1];
      next = this.presets[0];
    }

    // Calculate interpolation factor
    const prevHour = prev.hour;
    const nextHour = next.hour < prev.hour ? next.hour + 24 : next.hour;
    const adjustedHour = hour < prev.hour ? hour + 24 : hour;
    const range = nextHour - prevHour;
    const t = range > 0 ? (adjustedHour - prevHour) / range : 0;

    // Interpolate with easing
    const easedT = this.easeInOutCubic(t);

    return this.interpolate(prev, next, easedT);
  }

  /**
   * Cubic ease-in-out interpolation
   */
  private static easeInOutCubic(t: number): number {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * Interpolate between two presets
   */
  private static interpolate(a: TimeOfDayPreset, b: TimeOfDayPreset, t: number): InterpolatedConfig {
    return {
      skyTurbidity: this.lerp(a.skyTurbidity, b.skyTurbidity, t),
      skyRayleigh: this.lerp(a.skyRayleigh, b.skyRayleigh, t),
      skyMieCoefficient: this.lerp(a.skyMieCoefficient, b.skyMieCoefficient, t),
      skyMieDirectionalG: this.lerp(a.skyMieDirectionalG, b.skyMieDirectionalG, t),
      sunColor: this.lerpColor(a.sunColor, b.sunColor, t),
      sunIntensity: this.lerp(a.sunIntensity, b.sunIntensity, t),
      ambientColor: this.lerpColor(a.ambientColor, b.ambientColor, t),
      ambientIntensity: this.lerp(a.ambientIntensity, b.ambientIntensity, t),
      fogDensity: this.lerp(a.fogDensity, b.fogDensity, t),
      fogColor: this.lerpColor(a.fogColor, b.fogColor, t),
      bloomIntensity: this.lerp(a.bloomIntensity, b.bloomIntensity, t),
      bloomThreshold: this.lerp(a.bloomThreshold, b.bloomThreshold, t),
      exposure: this.lerp(a.toneMappingExposure, b.toneMappingExposure, t),
      starsOpacity: this.lerp(a.starsOpacity, b.starsOpacity, t),
      skyLightColor: this.lerpColor(a.sunColor, b.sunColor, t),
      groundLightColor: this.lerpColor([0.2, 0.15, 0.1], [0.15, 0.15, 0.15], t),
    };
  }

  private static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  private static lerpColor(
 a: [number, number, number],
 b: [number, number, number],
 t: number,
  ): [number, number, number] {
    return [
      this.lerp(a[0], b[0], t),
      this.lerp(a[1], b[1], t),
      this.lerp(a[2], b[2], t),
    ];
  }

  /**
   * Get time period name from hour
   */
  static getTimePeriodName(hour: number): string {
    if (hour >= 5 && hour < 7) return 'Dawn';
    if (hour >= 7 && hour < 12) return 'Morning';
    if (hour >= 12 && hour < 17) return 'Afternoon';
    if (hour >= 17 && hour < 20) return 'Dusk';
    return 'Night';
  }

  /**
   * Check if it's golden hour
   */
  static isGoldenHour(hour: number): boolean {
    return (hour >= 5.5 && hour < 7) || (hour >= 17 && hour < 19);
  }

  /**
   * Check if it's blue hour
   */
  static isBlueHour(hour: number): boolean {
    return (hour >= 5 && hour < 5.5) || (hour >= 19 && hour < 20);
  }
}