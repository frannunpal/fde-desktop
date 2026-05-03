/**
 * SunCalculationService - Calculate sun position based on geographic coordinates
 *
 * Uses SunCalc library for astronomical calculations.
 * Provides sun position, times (sunrise, sunset, golden hour), and day/night status.
 *
 * @see docs/plans/2026-05-01-cities-3d-lighting.md - FASE 1
 */

import SunCalc from 'suncalc';

/**
 * Geographic coordinates
 */
export interface GeoCoordinates {
  lat: number;
  lon: number;
}

/**
 * Sun position in degrees
 */
export interface SunPosition {
  /** Altitude/altitude in degrees (-90 to 90) */
  altitude: number;
  /** Azimuth in degrees (0 to 360, 0 = North) */
  azimuth: number;
}

/**
 * Sun events for a given day
 */
export interface SunTimes {
  sunrise: Date;
  sunset: Date;
  goldenHour: Date;
  goldenHourEnd: Date;
  nightEnd: Date;
  night: Date;
  solarNoon: Date;
  dusk: Date;
  dawn: Date;
}

/**
 * Sun position in 3D space for Three.js
 */
export interface SunPosition3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Default coordinates: Valencia, Spain
 */
export const DEFAULT_COORDS: GeoCoordinates = {
  lat: 39.4699,
  lon: -0.3763,
};

/**
 * Service for calculating sun position and times
 */
export class SunCalculationService {
  /**
   * Get sun position for given coordinates and date
   */
  getPosition(coords: GeoCoordinates, date: Date): SunPosition {
    const pos = SunCalc.getPosition(date, coords.lat, coords.lon);

    return {
      // Convert from radians to degrees
      altitude: pos.altitude * (180 / Math.PI),
      // Normalize azimuth so 0 = North, going clockwise
      azimuth: (pos.azimuth * (180 / Math.PI)) + 180,
    };
  }

  /**
   * Get sun position as 3D coordinates for Three.js Sky component
   * @param coords - Geographic coordinates
   * @param date - Date/time to calculate for
   * @param distance - Distance from origin (default 500, matches Sky shader)
   */
  getSunPosition3D(
    coords: GeoCoordinates,
    date: Date,
    distance: number = 500
  ): SunPosition3D {
    const { altitude, azimuth } = this.getPosition(coords, date);

    const altRad = altitude * (Math.PI / 180);
    const azRad = azimuth * (Math.PI / 180);

    return {
      x: distance * Math.cos(altRad) * Math.sin(azRad),
      y: distance * Math.sin(altRad),
      z: distance * Math.cos(altRad) * Math.cos(azRad),
    };
  }

  /**
   * Get sun position as tuple for Three.js (array format)
   */
  getSunPositionArray(
    coords: GeoCoordinates,
    date: Date,
    distance: number = 500
  ): [number, number, number] {
    const pos = this.getSunPosition3D(coords, date, distance);
    return [pos.x, pos.y, pos.z];
  }

  /**
   * Get sun event times for a given day
   */
  getTimes(coords: GeoCoordinates, date: Date): SunTimes {
    const times = SunCalc.getTimes(date, coords.lat, coords.lon);

    return {
      sunrise: times.sunrise,
      sunset: times.sunset,
      goldenHour: times.goldenHour,
      goldenHourEnd: times.goldenHourEnd,
      nightEnd: times.nightEnd,
      night: times.night,
      solarNoon: times.solarNoon,
      dusk: times.dusk,
      dawn: times.dawn,
    };
  }

  /**
   * Check if it's daytime (sun above horizon)
   */
  isDay(altitude: number): boolean {
    return altitude > 0;
  }

  /**
   * Check if it's golden hour
   */
  isGoldenHour(altitude: number): boolean {
    // Golden hour: sun between 0-6° above horizon
    return altitude > 0 && altitude < 6;
  }

  /**
   * Get descriptive name for time of day based on altitude
   */
  getTimePeriodByAltitude(altitude: number): string {
    if (altitude < -6) return 'Night';
    if (altitude < -0.83) return 'Astronomical Dawn';
    if (altitude < 0) return 'Dawn';
    if (altitude < 6) return 'Golden Hour';
    if (altitude < 12) return 'Morning';
    if (altitude < 18) return 'Day';
    if (altitude < 20) return 'Afternoon';
    return 'Midday';
  }

  /**
   * Get hour of day (0-24) from date
   */
  getHourFromDate(date: Date): number {
    return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  }

  /**
   * Create a date for a specific hour today
   */
  createDateForHour(hour: number, baseDate?: Date): Date {
    const base = baseDate ?? new Date();
    return new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      Math.floor(hour),
      (hour % 1) * 60
    );
  }

  /**
   * Get sun position as tuple for a manual timeOfDay (0-24) using a parabolic arc.
   * Sun rises at East (6h), reaches zenith at South (12h), sets at West (20h).
   * Returns a unit-radius position for Three.js Sky shader.
   */
  static getSunPositionFromTimeOfDay(timeOfDay: number): [number, number, number] {
    // Normalize to [0, 24)
    const hour = ((timeOfDay % 24) + 24) % 24;

    // Map 6-20 range to 0-PI arc (before 6 and after 20: sun below horizon)
    const t = (hour - 6) / 14; // 0 at 6am, 1 at 8pm
    const elevation = t >= 0 && t <= 1
      ? Math.sin(t * Math.PI) * 30  // 0 → 30° → 0 degrees (Preetham gives blue sky below 35°)
      : -10;                          // below horizon

    // Azimuth: 90° (East) at sunrise → 180° (South) at noon → 270° (West) at sunset
    const azimuth = t >= 0 && t <= 1
      ? 90 + t * 180
      : hour < 6 ? 90 : 270;

    const altRad = elevation * (Math.PI / 180);
    const azRad = azimuth * (Math.PI / 180);

    return [
      Math.cos(altRad) * Math.sin(azRad),
      Math.sin(altRad),
      Math.cos(altRad) * Math.cos(azRad),
    ];
  }
}

// Singleton instance for reuse
export const sunCalculationService = new SunCalculationService();