/**
 * useSunDayNightCycle — Day/night cycle for SunStudyApp
 *
 * Simplified version of useDayNightCycle that writes to sunStudyStore.
 * No atmosphere params, fog, vignette, or scene graph sync.
 *
 * Only writes: sunAngle, sunElevation (for Mapbox lights).
 */

import { useState, useEffect } from 'react';
import { useSunStudyStore } from '../../Infrastructure/Stores/sunStudyStore';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';

// ============================================================================
// Constants
// ============================================================================

const SUN_STUDY_COORDS = { lat: 39.456, lon: -0.352 };

// ============================================================================
// Hook
// ============================================================================

export function useSunDayNightCycle(): void {
  const useRealTime = useSunStudyStore(s => s.useRealTime);
  const storedTimeOfDay = useSunStudyStore(s => s.timeOfDay);
  const timeSpeed = useSunStudyStore(s => s.timeSpeed);
  const simulationDate = useSunStudyStore(s => s.simulationDate);
  const setTimeOfDay = useSunStudyStore(s => s.setTimeOfDay);
  const setSunAngle = useSunStudyStore(s => s.setSunAngle);
  const setSunElevation = useSunStudyStore(s => s.setSunElevation);
  const setAmbientIntensity = useSunStudyStore(s => s.setAmbientIntensity);
  const setDirectionalIntensity = useSunStudyStore(s => s.setDirectionalIntensity);

  // Track where simulation started
  const [simStart] = useState(() => ({ realMs: Date.now(), simHour: storedTimeOfDay }));

  const [timeOfDay, setLocalTime] = useState(() => {
    if (!useRealTime) return storedTimeOfDay;
    return new SunCalculationService().getHourFromDate(new Date());
  });

  // Time ticker
  useEffect(() => {
    if (!useRealTime && timeSpeed === 1) {
      const id = setTimeout(() => setLocalTime(storedTimeOfDay), 0);
      return () => clearTimeout(id);
    }

    const tick = () => {
      if (!useRealTime) {
        const elapsedH = ((Date.now() - simStart.realMs) / 3_600_000) * timeSpeed;
        const next = (((simStart.simHour + elapsedH) % 24) + 24) % 24;
        setLocalTime(next);
        setTimeOfDay(next);
      } else if (timeSpeed === 1) {
        setLocalTime(new SunCalculationService().getHourFromDate(new Date()));
      } else {
        const elapsedH = ((Date.now() - simStart.realMs) / 3_600_000) * timeSpeed;
        const next = (((simStart.simHour + elapsedH) % 24) + 24) % 24;
        setLocalTime(next);
        setTimeOfDay(next);
      }
    };

    const intervalMs = useRealTime && timeSpeed === 1 ? 5000 : 100;
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [useRealTime, timeSpeed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Instant update when real-time mode toggles ON
  useEffect(() => {
    if (useRealTime) {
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

  // Calculate sun angles + lighting from timeOfDay
  useEffect(() => {
    const baseDate = simulationDate ? new Date(simulationDate + 'T12:00:00') : undefined;

    const { azimuth, elevation } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
      timeOfDay,
      SUN_STUDY_COORDS,
      baseDate,
    );

    // Lighting intensity derived from sun elevation
    const ambientFactor = Math.min(1, Math.max(0, (elevation - 2) / 15));
    const isNight = elevation < 5;
    const thisAmbientIntensity = isNight ? 0.05 : 0.05 + ambientFactor * 0.1;
    const thisDirectionalIntensity = isNight ? 0.15 : 0.6 + ambientFactor * 0.6;

    setSunAngle(azimuth);
    setSunElevation(elevation);
    setAmbientIntensity(thisAmbientIntensity);
    setDirectionalIntensity(thisDirectionalIntensity);
  }, [
    timeOfDay,
    simulationDate,
    setSunAngle,
    setSunElevation,
    setAmbientIntensity,
    setDirectionalIntensity,
  ]);
}
