/**
 * useDayNightCycle - Hook for complete day/night cycle management
 *
 * Combines sun position calculation with visual preset interpolation
 * to provide all parameters needed for dynamic sky, lighting, and
 * post-processing effects.
 *
 * @see docs/plans/2026-05-01-cities-3d-lighting.md - FASE 2
 */

import { useMemo } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';
import {
  TimeOfDayInterpolator,
  type InterpolatedConfig,
} from '../../Application/UseCases/TimeOfDayInterpolator';

export interface DayNightState {
  currentTime: Date;
  hour: number;
  sunPosition: { altitude: number; azimuth: number };
  sunPosition3D: [number, number, number];
  isDay: boolean;
  isGoldenHour: boolean;
  isBlueHour: boolean;
  timePeriodName: string;
  config: InterpolatedConfig;
}

const sunService = new SunCalculationService();
const DEFAULT_COORDS = { lat: 39.4699, lon: -0.3763 }; // Valencia

export function useDayNightCycle(): DayNightState {
  const geoCoordinates = useCitiesStore((s) => s.geoCoordinates);
  const useRealTime = useCitiesStore((s) => s.useRealTime);
  const timeOfDay = useCitiesStore((s) => s.timeOfDay);

  const coords = geoCoordinates ?? DEFAULT_COORDS;

  // Calculate current time and hour
  const { currentTime, hour } = useMemo(() => {
    if (useRealTime) {
      const now = new Date();
      return { currentTime: now, hour: now.getHours() + now.getMinutes() / 60 };
    }
    // Manual mode: use timeOfDay as hour
    const now = new Date();
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      Math.floor(timeOfDay),
      (timeOfDay % 1) * 60,
    );
    return { currentTime: date, hour: timeOfDay };
  }, [useRealTime, timeOfDay]);

  // Sun position (altitude/azimuth in degrees)
  const sunPosition = useMemo(() => {
    return sunService.getPosition(coords, currentTime);
  }, [coords.lat, coords.lon, currentTime.getTime()]);

  // Sun position in 3D space (for directional light)
  const sunPosition3D = useMemo((): [number, number, number] => {
    const pos = sunService.getSunPosition3D(coords, currentTime, 500);
    return [pos.x, pos.y, pos.z];
  }, [coords.lat, coords.lon, currentTime.getTime()]);

  const isDay = sunService.isDay(sunPosition.altitude);

  // Interpolated visual presets
  const config = useMemo(() => {
    return TimeOfDayInterpolator.getConfigForHour(hour);
  }, [hour]);

  const timePeriodName = TimeOfDayInterpolator.getTimePeriodName(hour);
  const isGoldenHour = TimeOfDayInterpolator.isGoldenHour(hour);
  const isBlueHour = TimeOfDayInterpolator.isBlueHour(hour);

  return {
    currentTime,
    hour,
    sunPosition,
    sunPosition3D,
    isDay,
    isGoldenHour,
    isBlueHour,
    timePeriodName,
    config,
  };
}