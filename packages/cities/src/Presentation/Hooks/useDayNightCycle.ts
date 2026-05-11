/**
 * useDayNightCycle
 *
 * React hook that provides atmosphere params, sun position, and phase
 * derived from the current time of day. Supports both real-time (suncalc)
 * and manual (store-controlled) modes.
 *
 * Feeds flat store fields (sunAngle, sunElevation, fog, bloom, etc.) that
 * DeckGLMap and CitiesTheatre read from. Theatre overrides write to the same
 * fields so they take precedence when the editor is open.
 */

import { useState, useEffect, useMemo } from 'react';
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
      const id = setTimeout(() => setLocalTime(storedTimeOfDay), 0);
      return () => clearTimeout(id);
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
    // tick uses refs (timeOfDayRef, etc.) which stay current without dep tracking.
    // Adding them to deps would tear down and recreate the interval on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useRealTime, timeSpeed]);

  // Instant update when real-time mode toggles ON
  useEffect(() => {
    if (useRealTime) {
      // Immediately set to current real time
      const id = setTimeout(
        () => setLocalTime(new SunCalculationService().getHourFromDate(new Date())),
        0,
      );
      return () => clearTimeout(id);
    }
  }, [useRealTime]);

  // When manual slider moves, pick it up immediately
  useEffect(() => {
    if (!useRealTime && timeSpeed === 1) {
      const id = setTimeout(() => setLocalTime(storedTimeOfDay), 0);
      return () => clearTimeout(id);
    }
  }, [storedTimeOfDay, useRealTime, timeSpeed]);

  // Destructure once — avoids creating a new object reference on every render,
  // which would trigger the effect below (17 setters) on every call.
  const atmosphereParams = useMemo(
    () => DayNightCycleService.getAtmosphereParams(timeOfDay),
    [timeOfDay],
  );
  const {
    phase,
    turbidity,
    rayleigh,
    mieCoefficient,
    fogColor: apFogColor,
    fogDensity: apFogDensity,
    vignetteIntensity,
    toneMappingExposure,
  } = atmosphereParams;
  const sunPosition = SunCalculationService.getSunPositionFromTimeOfDay(timeOfDay);

  // Get store setters — Theatre overrides write to these same fields
  const setSunAngle = useCitiesStore(s => s.setSunAngle);
  const setSunElevation = useCitiesStore(s => s.setSunElevation);
  const setSunColor = useCitiesStore(s => s.setSunColor);
  const setTurbidity = useCitiesStore(s => s.setTurbidity);
  const setRayleigh = useCitiesStore(s => s.setRayleigh);
  const setMieCoefficient = useCitiesStore(s => s.setMieCoefficient);
  const setFogColor = useCitiesStore(s => s.setFogColor);
  const setFogDensity = useCitiesStore(s => s.setFogDensity);
  const setVignetteIntensity = useCitiesStore(s => s.setVignetteIntensity);
  const setToneMappingExposure = useCitiesStore(s => s.setToneMappingExposure);
  const setAmbientIntensity = useCitiesStore(s => s.setAmbientIntensity);
  const setDirectionalIntensity = useCitiesStore(s => s.setDirectionalIntensity);
  const setSkyOpacity = useCitiesStore(s => s.setSkyOpacity);
  const setCloudOpacity = useCitiesStore(s => s.setCloudOpacity);

  // Feed flat store fields — DeckGLMap reads from here.
  // Theatre overrides write to the same fields, so Theatre wins when active.
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);

  useEffect(() => {
    // Use real SunCalc with city coordinates for accurate sun angles
    const coords = geoCoordinates ?? { lat: 39.4699, lon: -0.3763 }; // Valencia default
    const { azimuth, elevation } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
      timeOfDay,
      coords,
    );
    const sunColor = SunCalculationService.getSunColor(elevation);

    setSunAngle(azimuth);
    setSunElevation(elevation);
    setSunColor(sunColor);
    setTurbidity(turbidity);
    setRayleigh(rayleigh);
    setMieCoefficient(mieCoefficient);
    setFogColor(apFogColor);
    setFogDensity(apFogDensity);
    setVignetteIntensity(vignetteIntensity);
    setToneMappingExposure(toneMappingExposure);

    // Lighting intensity derived from sun elevation
    const isNight = elevation < 5;
    setAmbientIntensity(isNight ? 0.05 : 0.3);
    setDirectionalIntensity(isNight ? 0.15 : 0.8);

    // Sky/cloud opacity — visible only during day, fade in/out with sun
    const dayFactor = Math.min(1, Math.max(0, (elevation - 2) / 15)); // 0 at night, 1 by ~17° elevation
    setSkyOpacity(dayFactor * 0.85);
    setCloudOpacity(dayFactor * 0.12);
  }, [
    timeOfDay,
    geoCoordinates,
    // Note: turbidity, rayleigh, mieCoefficient, apFogColor, apFogDensity,
    // vignetteIntensity, toneMappingExposure are all primitive values
    // derived from useMemo above — stable references, won't cause re-runs.
    turbidity,
    rayleigh,
    mieCoefficient,
    apFogColor,
    apFogDensity,
    vignetteIntensity,
    toneMappingExposure,
    setSunAngle,
    setSunElevation,
    setSunColor,
    setTurbidity,
    setRayleigh,
    setMieCoefficient,
    setFogColor,
    setFogDensity,
    setVignetteIntensity,
    setToneMappingExposure,
    setAmbientIntensity,
    setDirectionalIntensity,
    setSkyOpacity,
    setCloudOpacity,
  ]);

  return {
    timeOfDay,
    phase,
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
