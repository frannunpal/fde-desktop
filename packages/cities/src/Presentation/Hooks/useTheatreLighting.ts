/**
 * useTheatreLighting
 *
 * Hook that provides lighting params for Theatre.js integration.
 * When Theatre editor is active, values from store override day/night cycle.
 * When Theatre editor is inactive, uses day/night cycle values.
 */

import { useMemo } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useDayNightCycle } from './useDayNightCycle';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';
import { DayNightCycleService } from '../../Application/Services/DayNightCycleService';
import type { AtmosphereParams } from '../../Shared/Types/scene3d';

export interface TheatreLightingParams {
  /** Whether Theatre editor is active and overriding values */
  isOverriding: boolean;
  /** Whether it's night time (affects bloom intensity) */
  isNight: boolean;
  /** Ambient light intensity (0-3) */
  ambientIntensity: number;
  /** Directional/sun light intensity (0-3) */
  directionalIntensity: number;
  /** Sun position as unit vector [x, y, z] */
  sunPosition: [number, number, number];
  /** Full atmosphere params (theatre overrides merged) */
  atmosphereParams: AtmosphereParams;
}

/**
 * Returns lighting params with Theatre overrides when editor is active.
 *
 * Priority:
 * 1. When showTheatreEditor=true: use all Theatre controls from store
 * 2. When showTheatreEditor=false: use day/night cycle calculated values
 */
export function useTheatreLighting(): TheatreLightingParams {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);

  // Theatre overrides
  const theatreSunAngle = useCitiesStore(s => s.sunAngle);
  const theatreSunElevation = useCitiesStore(s => s.sunElevation);
  const theatreAmbientIntensity = useCitiesStore(s => s.ambientIntensity);
  const theatreDirectionalIntensity = useCitiesStore(s => s.directionalIntensity);

  // Sky overrides
  const theatreTurbidity = useCitiesStore(s => s.turbidity);
  const theatreRayleigh = useCitiesStore(s => s.rayleigh);
  const theatreMieCoefficient = useCitiesStore(s => s.mieCoefficient);
  const theatreMieDirectionalG = useCitiesStore(s => s.mieDirectionalG);

  // Fog overrides
  const theatreFogDensity = useCitiesStore(s => s.fogDensity);
  const theatreFogNear = useCitiesStore(s => s.fogNear);
  const theatreFogFar = useCitiesStore(s => s.fogFar);

  // Post-processing overrides
  const theatreBloomIntensity = useCitiesStore(s => s.bloomIntensity);
  const theatreBloomThreshold = useCitiesStore(s => s.bloomThreshold);
  const theatreBloomRadius = useCitiesStore(s => s.bloomRadius);
  const theatreVignetteIntensity = useCitiesStore(s => s.vignetteIntensity);
  const theatreToneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const theatreToneMappingWhitePoint = useCitiesStore(s => s.toneMappingWhitePoint);

  const { atmosphereParams, sunPosition: dayNightSunPosition, timeOfDay } = useDayNightCycle();

  // Calculate isNight from current time of day for bloom intensity
  const isNightTime = DayNightCycleService.isNightTime(timeOfDay);

  return useMemo(() => {
    if (!showTheatreEditor) {
      return {
        isOverriding: false,
        isNight: isNightTime,
        ambientIntensity: atmosphereParams.hemisphereIntensity,
        directionalIntensity: atmosphereParams.sunIntensity,
        sunPosition: dayNightSunPosition,
        atmosphereParams,
      };
    }

    // Theatre mode: calculate sun position from angle/elevation
    const theatreSunPosition = SunCalculationService.getSunPositionFromAngles(
      theatreSunAngle,
      theatreSunElevation,
    );

    // Merge Theatre values into atmosphere params
    const mergedAtmosphereParams: AtmosphereParams = {
      ...atmosphereParams,
      // Lighting
      hemisphereIntensity: theatreAmbientIntensity,
      sunIntensity: theatreDirectionalIntensity,
      // Sky
      turbidity: theatreTurbidity,
      rayleigh: theatreRayleigh,
      mieCoefficient: theatreMieCoefficient,
      mieDirectionalG: theatreMieDirectionalG,
      // Fog
      fogDensity: theatreFogDensity,
      fogNear: theatreFogNear,
      fogFar: theatreFogFar,
      // Post-processing
      bloomIntensity: theatreBloomIntensity,
      bloomThreshold: theatreBloomThreshold,
      bloomRadius: theatreBloomRadius,
      vignetteIntensity: theatreVignetteIntensity,
      toneMappingExposure: theatreToneMappingExposure,
      toneMappingWhitePoint: theatreToneMappingWhitePoint,
    };

    // Determine if night based on elevation (sun below horizon)
    const isNight = theatreSunElevation < 0;

    return {
      isOverriding: true,
      isNight,
      ambientIntensity: theatreAmbientIntensity,
      directionalIntensity: theatreDirectionalIntensity,
      sunPosition: theatreSunPosition,
      atmosphereParams: mergedAtmosphereParams,
    };
  }, [
    showTheatreEditor,
    theatreSunAngle,
    theatreSunElevation,
    theatreAmbientIntensity,
    theatreDirectionalIntensity,
    theatreTurbidity,
    theatreRayleigh,
    theatreMieCoefficient,
    theatreMieDirectionalG,
    theatreFogDensity,
    theatreFogNear,
    theatreFogFar,
    theatreBloomIntensity,
    theatreBloomThreshold,
    theatreBloomRadius,
    theatreVignetteIntensity,
    theatreToneMappingExposure,
    theatreToneMappingWhitePoint,
    atmosphereParams,
    dayNightSunPosition,
    isNightTime,
  ]);
}
