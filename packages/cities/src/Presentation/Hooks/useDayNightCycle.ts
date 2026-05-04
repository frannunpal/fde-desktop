/**
 * useDayNightCycle
 *
 * React hook that provides atmosphere params, sun position, and phase
 * derived from the current time of day. Supports both real-time (suncalc)
 * and manual (store-controlled) modes.
 *
 * Always updates store.render with the interpolated atmosphere base.
 * useTheatreRender layers Theatre overrides on top while the editor is open.
 *
 * @see docs/plans/render-state-unification.md
 */

import { useState, useEffect } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { DayNightCycleService } from '../../Application/Services/DayNightCycleService';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';
import type { AtmosphereParams, DayPhase } from '../../Shared/Types/scene3d';

export interface UseDayNightCycleReturn {
  timeOfDay: number;
  phase: DayPhase;
  atmosphereParams: AtmosphereParams;
  /** Unit-length [x,y,z] for Three.js Sky sunPosition prop */
  sunPosition: [number, number, number];
  isNight: boolean;
  isSunBelowHorizon: boolean;
}

export function useDayNightCycle(): UseDayNightCycleReturn {
  const useRealTime = useCitiesStore(s => s.useRealTime);
  const storedTimeOfDay = useCitiesStore(s => s.timeOfDay);
  const timeSpeed = useCitiesStore(s => s.timeSpeed);
  const setTimeOfDay = useCitiesStore(s => s.setTimeOfDay);

  // For accelerated mode: track where simulation started
  const [simStart] = useState(() => ({ realMs: Date.now(), simHour: storedTimeOfDay }));

  const [timeOfDay, setLocalTime] = useState(() => {
    if (!useRealTime) return storedTimeOfDay;
    return new SunCalculationService().getHourFromDate(new Date());
  });

  useEffect(() => {
    // Manual, no acceleration: mirror store directly
    if (!useRealTime && timeSpeed === 1) {
      setLocalTime(storedTimeOfDay);
      return;
    }

    const tick = () => {
      if (!useRealTime) {
        // Accelerated manual simulation
        const elapsedH = ((Date.now() - simStart.realMs) / 3_600_000) * timeSpeed;
        const next = (((simStart.simHour + elapsedH) % 24) + 24) % 24;
        setLocalTime(next);
        setTimeOfDay(next);
      } else if (timeSpeed === 1) {
        // Real clock, 1× speed
        setLocalTime(new SunCalculationService().getHourFromDate(new Date()));
      } else {
        // Real clock, accelerated
        const elapsedH = ((Date.now() - simStart.realMs) / 3_600_000) * timeSpeed;
        const next = (((simStart.simHour + elapsedH) % 24) + 24) % 24;
        setLocalTime(next);
        setTimeOfDay(next);
      }
    };

    const intervalMs = useRealTime && timeSpeed === 1 ? 5000 : 100;
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useRealTime, timeSpeed]);

  // Instant update when real-time mode toggles ON
  useEffect(() => {
    if (useRealTime) {
      // Immediately set to current real time
      setLocalTime(new SunCalculationService().getHourFromDate(new Date()));
    }
  }, [useRealTime]);

  // When manual slider moves, pick it up immediately
  useEffect(() => {
    if (!useRealTime && timeSpeed === 1) {
      setLocalTime(storedTimeOfDay);
    }
  }, [storedTimeOfDay, useRealTime, timeSpeed]);

  const atmosphereParams = DayNightCycleService.getAtmosphereParams(timeOfDay);
  const sunPosition = SunCalculationService.getSunPositionFromTimeOfDay(timeOfDay);

  // Get camera params from store (these don't change with day/night)
  const cameraFov = useCitiesStore(s => s.cameraFov);
  const cameraNear = useCitiesStore(s => s.cameraNear);
  const cameraFar = useCitiesStore(s => s.cameraFar);
  const orbitMinDistance = useCitiesStore(s => s.orbitMinDistance);
  const orbitMaxDistance = useCitiesStore(s => s.orbitMaxDistance);

  // Atmosphere base — always feeds store.render. Theatre overrides on top when active.
  const updateRender = useCitiesStore(s => s.updateRender);

  useEffect(() => {
    const isNight = DayNightCycleService.isNightTime(timeOfDay);
    const isSunBelowHorizon = DayNightCycleService.isSunBelowHorizon(timeOfDay);

    updateRender({
      timeOfDay,
      phase: atmosphereParams.phase,
      isNight,
      isSunBelowHorizon,
      sunPosition,

      // Sky params from atmosphere
      turbidity: atmosphereParams.turbidity,
      rayleigh: atmosphereParams.rayleigh,
      mieCoefficient: atmosphereParams.mieCoefficient,
      mieDirectionalG: atmosphereParams.mieDirectionalG,

      // Lighting from atmosphere
      sunColor: atmosphereParams.sunColor,
      sunIntensity: atmosphereParams.sunIntensity,
      skyColor: atmosphereParams.skyColor,
      groundColor: atmosphereParams.groundColor,
      hemisphereIntensity: atmosphereParams.hemisphereIntensity,

      // Post-processing from atmosphere
      bloomIntensity: atmosphereParams.bloomIntensity,
      bloomThreshold: atmosphereParams.bloomThreshold,
      bloomRadius: atmosphereParams.bloomRadius,
      vignetteIntensity: atmosphereParams.vignetteIntensity,
      toneMappingExposure: atmosphereParams.toneMappingExposure,
      toneMappingWhitePoint: atmosphereParams.toneMappingWhitePoint,

      // Fog from atmosphere
      fogColor: atmosphereParams.fogColor,
      fogDensity: atmosphereParams.fogDensity,
      fogNear: atmosphereParams.fogNear,
      fogFar: atmosphereParams.fogFar,

      // Window emissive from atmosphere
      windowEmissiveColor: atmosphereParams.windowEmissiveColor,
      windowEmissiveIntensity: atmosphereParams.windowEmissiveIntensity,
      windowLitFraction: atmosphereParams.windowLitFraction,

      // Camera from store (not computed by day/night)
      cameraFov,
      cameraNear,
      cameraFar,
      orbitMinDistance,
      orbitMaxDistance,
    });
  }, [
    timeOfDay,
    atmosphereParams,
    sunPosition,
    updateRender,
    cameraFov,
    cameraNear,
    cameraFar,
    orbitMinDistance,
    orbitMaxDistance,
  ]);

  return {
    timeOfDay,
    phase: atmosphereParams.phase,
    atmosphereParams,
    sunPosition,
    isNight: DayNightCycleService.isNightTime(timeOfDay),
    isSunBelowHorizon: DayNightCycleService.isSunBelowHorizon(timeOfDay),
  };
}

// ============================================================================
// Pure helper exports
// ============================================================================

export function getDayPhaseFromTime(timeOfDay: number): DayPhase {
  return DayNightCycleService.getPhase(timeOfDay);
}

export function isNightTime(timeOfDay: number): boolean {
  return DayNightCycleService.isNightTime(timeOfDay);
}

export function isSunBelowHorizon(timeOfDay: number): boolean {
  return DayNightCycleService.isSunBelowHorizon(timeOfDay);
}
