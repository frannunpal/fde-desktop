/**
 * useSunPosition - Hook for calculating sun position
 *
 * Provides sun position based on geographic coordinates and time.
 * Supports both real-time tracking and manual time control.
 *
 * @see docs/plans/2026-05-01-cities-3d-lighting.md - FASE 1
 */

import { useMemo } from 'react';
import {
  SunCalculationService,
  DEFAULT_COORDS,
  type SunPosition,
  type GeoCoordinates,
} from '../../Application/UseCases/SunCalculationService';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

const sunService = new SunCalculationService();

export interface UseSunPositionResult {
  /** Current date/time being used */
  currentDate: Date;
  /** Hour of day (0-24, fractional) */
  hour: number;
  /** Sun position in degrees */
  sunPosition: SunPosition;
  /** Sun position as 3D coordinates for Three.js */
  sunPosition3D: [number, number, number];
  /** Altitude in degrees (negative = night) */
  altitude: number;
  /** Azimuth in degrees (0 = North, 90 = East) */
  azimuth: number;
  /** Is sun above horizon? */
  isDay: boolean;
  /** Is it golden hour? */
  isGoldenHour: boolean;
  /** Time period name */
  timePeriodName: string;
  /** Geographic coordinates being used */
  coords: GeoCoordinates;
}

export interface UseSunPositionOptions {
  /** Distance from origin for 3D position (default: 500) */
  distance?: number;
}

/**
 * Hook for calculating sun position
 *
 * @example
 * ```tsx
 * const { sunPosition3D, isDay } = useSunPosition();
 *
 * <Sky sunPosition={sunPosition3D} />
 * <directionalLight position={sunPosition3D} intensity={isDay ? 1.5 : 0.1} />
 * ```
 */
export function useSunPosition(
  options: UseSunPositionOptions = {}
): UseSunPositionResult {
  const { distance = 500 } = options;

  const useRealTime = useCitiesStore((s) => s.useRealTime);
  const timeOfDay = useCitiesStore((s) => s.timeOfDay);
  const geoCoordinates = useCitiesStore((s) => s.geoCoordinates);

  // Use provided coordinates or default
  const coords: GeoCoordinates = geoCoordinates ?? DEFAULT_COORDS;

  // Calculate current date based on mode
  const { currentDate, hour } = useMemo(() => {
    if (useRealTime) {
      const now = new Date();
      return {
        currentDate: now,
        hour: now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600,
      };
    }

    // Manual mode: create date from timeOfDay
    const now = new Date();
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      Math.floor(timeOfDay),
      (timeOfDay % 1) * 60
    );
    return { currentDate: date, hour: timeOfDay };
  }, [useRealTime, timeOfDay]);

  // Calculate sun position
  const sunPosition = useMemo<SunPosition>(() => {
    return sunService.getPosition(coords, currentDate);
  }, [coords.lat, coords.lon, currentDate.getTime()]);

  // Calculate 3D position for Three.js
  const sunPosition3D = useMemo<[number, number, number]>(() => {
    return sunService.getSunPositionArray(coords, currentDate, distance);
  }, [coords.lat, coords.lon, currentDate.getTime(), distance]);

  // Derived values
  const { altitude, azimuth } = sunPosition;
  const isDay = sunService.isDay(altitude);
  const isGoldenHour = sunService.isGoldenHour(altitude);
  const timePeriodName = sunService.getTimePeriodByAltitude(altitude);

  return {
    currentDate,
    hour,
    sunPosition,
    sunPosition3D,
    altitude,
    azimuth,
    isDay,
    isGoldenHour,
    timePeriodName,
    coords,
  };
}