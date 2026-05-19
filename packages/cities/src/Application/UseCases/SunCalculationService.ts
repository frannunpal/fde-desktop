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
      azimuth: pos.azimuth * (180 / Math.PI) + 180,
    };
  }

  /**
   * Get sun position as 3D coordinates for Three.js Sky component
   * @param coords - Geographic coordinates
   * @param date - Date/time to calculate for
   * @param distance - Distance from origin (default 500, matches Sky shader)
   */
  getSunPosition3D(coords: GeoCoordinates, date: Date, distance: number = 500): SunPosition3D {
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
    distance: number = 500,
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
      (hour % 1) * 60,
    );
  }

  /**
   * Get sun position as tuple for a manual timeOfDay (0-24) using a parabolic arc.
   * Sun rises at East (6h), reaches zenith at South (12h), sets at West (20h).
   * Returns position SCALED to 40000 (same as getSunPositionFromAngles) for Three.js Sky shader.
   */
  static getSunPositionFromTimeOfDay(timeOfDay: number): [number, number, number] {
    // Normalize to [0, 24)
    const hour = ((timeOfDay % 24) + 24) % 24;

    // Map 6-20 range to 0-PI arc (before 6 and after 20: sun below horizon)
    const t = (hour - 6) / 14; // 0 at 6am, 1 at 8pm
    const elevation =
      t >= 0 && t <= 1
        ? Math.sin(t * Math.PI) * 50 // 50° máximo - viable con rayleigh alto (≥3) + ACES tone mapping
        : -10; // below horizon

    // Azimuth: 90° (East) at sunrise → 180° (South) at noon → 270° (West) at sunset
    const azimuth = t >= 0 && t <= 1 ? 90 + t * 180 : hour < 6 ? 90 : 270;

    const altRad = elevation * (Math.PI / 180);
    const azRad = azimuth * (Math.PI / 180);

    // Use same SCALE as getSunPositionFromAngles for consistency
    const SCALE = 40000;

    return [
      Math.cos(altRad) * Math.sin(azRad) * SCALE,
      Math.sin(altRad) * SCALE,
      Math.cos(altRad) * Math.cos(azRad) * SCALE,
    ];
  }

  /**
   * Get sun angles (azimuth, elevation) from timeOfDay (0-24).
   * Matches the parabolic arc used in getSunPositionFromTimeOfDay.
   * @returns { azimuth: number (0-360), elevation: number (-90 to 90) }
   */
  static getSunAnglesFromTimeOfDay(timeOfDay: number): { azimuth: number; elevation: number } {
    const hour = ((timeOfDay % 24) + 24) % 24;
    const t = (hour - 6) / 14; // 0 at 6am, 1 at 8pm

    const elevation =
      t >= 0 && t <= 1
        ? Math.sin(t * Math.PI) * 50 // max 50° at noon
        : -10; // below horizon at night

    const azimuth =
      t >= 0 && t <= 1
        ? 90 + t * 180 // East (90°) → South (180°) → West (270°)
        : hour < 6
          ? 90
          : 270;

    return { azimuth, elevation };
  }

  /**
   * Get sun angles (azimuth, elevation) from timeOfDay (0-24) using real SunCalc
   * with the given geographic coordinates and today's date.
   * This replaces the parabolic approximation with accurate astronomical calculation.
   * @param timeOfDay - Hour of day (0-24, fractional)
   * @param coords - Geographic coordinates (lat, lon)
   * @param date - Optional date (defaults to today)
   * @returns { azimuth: number (0-360), elevation: number (-90 to 90) }
   */
  static getSunAnglesFromTimeOfDayAndCoords(
    timeOfDay: number,
    coords: GeoCoordinates,
    date?: Date,
  ): { azimuth: number; elevation: number } {
    const baseDate = date ?? new Date();
    // Convert timeOfDay (local solar time at the city) to UTC.
    // SunCalc expects UTC time; the city's longitude determines the offset.
    // Offset = lon / 15 (degrees to hours), positive East, negative West.
    const lonOffset = coords.lon / 15;
    let utcHour = timeOfDay - lonOffset;
    // Wrap to [0, 24) range
    utcHour = ((utcHour % 24) + 24) % 24;
    const d = new Date(
      Date.UTC(
        baseDate.getUTCFullYear(),
        baseDate.getUTCMonth(),
        baseDate.getUTCDate(),
        Math.floor(utcHour),
        (utcHour % 1) * 60,
        0,
        0,
      ),
    );

    // getPosition() already returns azimuth in navigational degrees (0=North, clockwise)
    // and altitude in degrees. No further conversion needed.
    const sunPos = sunCalculationService.getPosition(coords, d);
    return {
      azimuth: sunPos.azimuth,
      elevation: sunPos.altitude,
    };
  }

  /**
   * Get sun position from Theatre.js angle/elevation controls.
   * @param azimuth - Sun azimuth angle (0-360°, 0=North, 90=East, 180=South, 270=West)
   * @param elevation - Sun elevation angle (0-90°, 0=horizon, 90=zenith)
   * @returns Unit-length [x, y, z] position for Three.js Sky shader
   */
  static getSunPositionFromAngles(azimuth: number, elevation: number): [number, number, number] {
    const altRad = elevation * (Math.PI / 180);
    const azRad = azimuth * (Math.PI / 180);

    // Scale to large coordinates (like mam-mam.net example) for proper Sky shader
    const SCALE = 40000;

    return [
      Math.cos(altRad) * Math.sin(azRad) * SCALE,
      Math.sin(altRad) * SCALE,
      Math.cos(altRad) * Math.cos(azRad) * SCALE,
    ];
  }

  /**
   * Get unit direction vector FROM the scene TOWARDS the sun.
   * Returns in Y-up convention: [East=X, Up=Y, North=Z].
   * Consumers (DirectionalLight, ShadowMapEffect) work in Z-up common space
   * ([East=X, South=Y, Up=Z]) and must swap Y↔Z at the point of use.
   *
   * DirectionalLight expects direction FROM light TO scene (negated in phong shader).
   * Azimuth convention: 0=North, 90=East, 180=South.
   *
   * @param azimuth - Sun azimuth in degrees (0-360)
   * @param elevation - Sun elevation in degrees (-90 to 90)
   * @returns Unit-length [x, y, z] direction vector in Y-up convention (East, Up, North)
   */
  static getSunDirection(azimuth: number, elevation: number): [number, number, number] {
    const azRad = (azimuth * Math.PI) / 180;
    // Do NOT clamp elevation — clamping to [0,90] collapses all daytime elevations
    // toward the horizon, which rotates the shadow frustum away from the scene and
    // makes shadows disappear except at sunrise/sunset when elevation ≈ 0.
    const polRad = ((90 - elevation) * Math.PI) / 180;
    return [
      Math.sin(polRad) * Math.sin(azRad),
      Math.cos(polRad),
      Math.sin(polRad) * Math.cos(azRad),
    ];
  }

  /**
   * Get sun color based on altitude.
   * High altitude (midday) → white/blue-white
   * Low altitude (golden hour) → warm orange/yellow
   * Below horizon → deep blue
   * @param altitude - Sun altitude in degrees (-90 to 90)
   * @returns Hex color string
   */
  static getSunColor(altitude: number): string {
    if (altitude < -6) {
      // Night: deep blue
      return '#1a2244';
    } else if (altitude < 0) {
      // Below horizon: dark blue to deep blue transition
      const blend = (altitude + 6) / 6; // 0 at -6°, 1 at 0°
      return this.lerpColor('#1a2244', '#2a3355', blend);
    } else if (altitude < 6) {
      // Golden hour / sunrise: warm orange to yellow transition
      const blend = altitude / 6; // 0 at 0°, 1 at 6°
      return this.lerpColor('#ff9944', '#ffee88', blend);
    } else if (altitude < 20) {
      // Morning/evening: warm yellow to white transition
      const blend = (altitude - 6) / 14; // 0 at 6°, 1 at 20°
      return this.lerpColor('#ffee88', '#fff8e0', blend);
    } else {
      // Midday: white to slight blue-white
      const blend = Math.min(1, (altitude - 20) / 70); // 0 at 20°, 1 at 90°
      return this.lerpColor('#fff8e0', '#f0f4ff', blend);
    }
  }

  /**
   * Get ambient sky color based on sun altitude.
   * Night → dark blue, twilight → blue, day → white/light blue.
   * Research values: night #334466, blue hour #4455aa, golden hour #7799dd, day #ffffff
   * @param altitude - Sun altitude in degrees (-90 to 90)
   * @returns Hex color string
   */
  static getAmbientColor(altitude: number): string {
    if (altitude < -10) {
      // Deep night: dark blue
      return '#1a2244';
    } else if (altitude < -0.5) {
      // Night/twilight transition
      const blend = (altitude + 10) / 9.5;
      return this.lerpColor('#1a2244', '#4455aa', blend);
    } else if (altitude < 6) {
      // Golden hour / sunrise: blue in shadows
      const blend = (altitude + 0.5) / 6.5;
      return this.lerpColor('#4455aa', '#c0d0ff', blend);
    } else if (altitude < 20) {
      // Morning/evening: light blue to white
      const blend = (altitude - 6) / 14;
      return this.lerpColor('#c0d0ff', '#e8eeff', blend);
    } else {
      // Midday: white with slight warmth
      const blend = Math.min(1, (altitude - 20) / 70);
      return this.lerpColor('#e8eeff', '#f0f4ff', blend);
    }
  }

  static lerpColor(a: string, b: string, t: number): string {
    // Validate hex format — if invalid, return target color (t >= 0.5 ? b : a)
    if (!/^#[0-9a-fA-F]{6}$/.test(a) || !/^#[0-9a-fA-F]{6}$/.test(b)) {
      console.warn(`[SunCalc] lerpColor received invalid hex: a=${a}, b=${b}`);
      return t >= 0.5 ? b : a;
    }
    const ar = parseInt(a.slice(1, 3), 16);
    const ag = parseInt(a.slice(3, 5), 16);
    const ab = parseInt(a.slice(5, 7), 16);
    const br = parseInt(b.slice(1, 3), 16);
    const bg = parseInt(b.slice(3, 5), 16);
    const bb = parseInt(b.slice(5, 7), 16);
    const r = Math.max(0, Math.min(255, Math.round(ar + (br - ar) * t)));
    const g = Math.max(0, Math.min(255, Math.round(ag + (bg - ag) * t)));
    const bv = Math.max(0, Math.min(255, Math.round(ab + (bb - ab) * t)));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bv.toString(16).padStart(2, '0')}`;
  }
}

// Singleton instance for reuse
export const sunCalculationService = new SunCalculationService();
