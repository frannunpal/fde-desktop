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
 *
 * Camera movement → debounced (300ms) → SunCalc recalculates → smooth rAF transition (800ms)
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

// ============================================================================
// Constants
// ============================================================================

/** How long to wait after the last camera move before recalculation (ms) */
const CAMERA_SETTLE_MS = 300;

/** Duration of the rAF lighting transition (ms) */
const LIGHTING_TRANSITION_MS = 800;

/**
 * Throttle interval for syncing animated store fields back to sceneNode.values.
 * The SceneOutliner only needs to look "live" — ~4Hz is enough. Throttling
 * avoids cloning the sceneNodes array on every rAF tick, which would invalidate
 * downstream memos (e.g. nodeMap in ThreeScene3D) at 60Hz.
 */
const SCENE_NODE_SYNC_THROTTLE_MS = 200;

/**
 * Map animated store fields to sceneNode (schemaType, valuesKey) so the
 * SceneOutliner / Theatre panel shows live values during the day/night cycle.
 */
const FIELD_TO_NODE: Record<string, [string, string]> = {
  fogColor: ['fog', 'color'],
  fogDensity: ['fog', 'density'],
  fogNear: ['fog', 'near'],
  fogFar: ['fog', 'far'],
  vignetteIntensity: ['vignette', 'intensity'],
  toneMappingExposure: ['tone-mapping', 'exposure'],
  ambientColor: ['ambient-light', 'color'],
  ambientIntensity: ['ambient-light', 'intensity'],
  sunColor: ['directional-light', 'color'],
  directionalIntensity: ['directional-light', 'intensity'],
};

/** Fields that get animated when SunCalc recalculates */
const ANIMATED_FIELDS = [
  'sunAngle',
  'sunElevation',
  'sunColor',
  'fogDensity',
  'fogNear',
  'fogFar',
  'fogColor',
  'vignetteIntensity',
  'toneMappingExposure',
  'ambientIntensity',
  'directionalIntensity',
  // Window emissive — driven by DayNightCycleService keyframes
  'windowEmissiveIntensity',
  'windowLitFraction',
  'windowEmissiveColor',
  // Bloom — driven by DayNightCycleService keyframes
  'bloomIntensityOverride',
  'bloomRadius',
  'bloomLuminanceThreshold',
  // Ambient light color — sky tint (from hemisphere skyColor)
  'ambientColor',
  // Hemisphere light colors — driven by DayNightCycleService keyframes
  'hemiLightSkyColor',
  'hemiLightGroundColor',
  'hemiLightIntensity',
  // Sky shader params — driven by DayNightCycleService keyframes
  'skyTurbidity',
  'skyRayleigh',
] as const;

// ============================================================================
// Hook
// ============================================================================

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
    fogColor: apFogColor,
    fogDensity: apFogDensity,
    vignetteIntensity,
    toneMappingExposure,
  } = atmosphereParams;
  const sunPosition = SunCalculationService.getSunPositionFromTimeOfDay(timeOfDay);

  // --- Camera settle debounce ---
  // Only recalculate SunCalc once the camera has settled for CAMERA_SETTLE_MS.
  const camLat = useCitiesStore(s => s.camLat);
  const camLon = useCitiesStore(s => s.camLon);
  const simulationDate = useCitiesStore(s => s.simulationDate);

  const [settledLat, setSettledLat] = useState(camLat);
  const [settledLon, setSettledLon] = useState(camLon);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettledLat(camLat);
      setSettledLon(camLon);
    }, CAMERA_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [camLat, camLon]);

  // --- Animated lighting transition ---
  // When deps change, calculate target values and animate from current → target via rAF.
  useEffect(() => {
    // Use real SunCalc with camera coordinates for accurate sun angles
    const coords = { lat: settledLat, lon: settledLon };
    // Build Date from simulationDate (ISO string) or use today
    const baseDate = simulationDate
      ? new Date(simulationDate + 'T12:00:00') // midday to avoid timezone edge cases
      : undefined;
    const { azimuth, elevation } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
      timeOfDay,
      coords,
      baseDate,
    );
    const thisSunColor = SunCalculationService.getSunColor(elevation);

    // Lighting intensity derived from sun elevation — gradient from night to midday.
    // Keep ambient LOW during the day so shadows remain visible (high ambient washes them out).
    const ambientFactor = Math.min(1, Math.max(0, (elevation - 2) / 15)); // 0 at night, 1 by ~17°
    const thisAmbientIntensity = 0.05 + ambientFactor * 0.1; // 0.05 night → 0.15 midday
    const isNight = elevation < 5;
    const thisDirectionalIntensity = isNight ? 0.15 : 0.6 + ambientFactor * 0.6; // 0.6 dawn → 1.2 midday

    // --- Target values ---
    const target: Record<string, number | string> = {
      sunAngle: azimuth,
      sunElevation: elevation,
      sunColor: thisSunColor,
      fogDensity: apFogDensity,
      fogNear: atmosphereParams.fogNear,
      fogFar: atmosphereParams.fogFar,
      fogColor: apFogColor,
      vignetteIntensity,
      toneMappingExposure,
      ambientIntensity: thisAmbientIntensity,
      directionalIntensity: thisDirectionalIntensity,
      // Window emissive
      windowEmissiveIntensity: atmosphereParams.windowEmissiveIntensity,
      windowLitFraction: atmosphereParams.windowLitFraction,
      windowEmissiveColor: atmosphereParams.windowEmissiveColor,
      // Bloom
      bloomIntensityOverride: atmosphereParams.bloomIntensity,
      bloomRadius: atmosphereParams.bloomRadius,
      bloomLuminanceThreshold: atmosphereParams.bloomThreshold,
      // Ambient light color (sky tint for shadow fill)
      ambientColor: atmosphereParams.skyColor,
      // Hemisphere light
      hemiLightSkyColor: atmosphereParams.skyColor,
      hemiLightGroundColor: atmosphereParams.groundColor,
      hemiLightIntensity: atmosphereParams.hemisphereIntensity,
      // Sky shader
      skyTurbidity: atmosphereParams.skyTurbidity,
      skyRayleigh: atmosphereParams.skyRayleigh,
    };

    // Capture current store values as animation start
    const store = useCitiesStore.getState() as unknown as Record<string, unknown>;
    const start: Record<string, number | string> = {};
    for (const key of ANIMATED_FIELDS) {
      const v = store[key];
      start[key] =
        v !== undefined ? (v as number | string) : typeof target[key] === 'number' ? 0 : '#000000';
    }

    // --- rAF animation loop ---
    const duration = LIGHTING_TRANSITION_MS;
    const startTime = performance.now();

    // Helper: easeOutCubic for smooth deceleration
    const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

    let rafId: number;
    let lastSyncAt = 0;

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = easeOutCubic(progress);

      const updates: Record<string, unknown> = {};
      for (const key of ANIMATED_FIELDS) {
        const fromVal = start[key];
        const toVal = target[key];
        if (typeof fromVal === 'number' && typeof toVal === 'number') {
          let diff = toVal - fromVal;
          // Circular lerp for azimuth angles — always take the shortest arc.
          if (key === 'sunAngle') {
            diff = (((diff % 360) + 540) % 360) - 180;
          }
          const raw = fromVal + diff * eased;
          updates[key] = toVal <= 1 && toVal >= 0 ? Math.min(1, Math.max(0, raw)) : raw;
        } else if (
          typeof fromVal === 'string' &&
          typeof toVal === 'string' &&
          fromVal.startsWith('#') &&
          toVal.startsWith('#')
        ) {
          updates[key] = SunCalculationService.lerpColor(fromVal, toVal, eased);
        }
      }

      // Paso 2: throttle the sceneNodes sync. Outliner only needs ~5Hz to look live.
      // Always sync on the final tick (progress === 1) so end-state is exact.
      const shouldSync = progress === 1 || now - lastSyncAt >= SCENE_NODE_SYNC_THROTTLE_MS;
      let nextSceneNodes: ReturnType<typeof useCitiesStore.getState>['sceneNodes'] | undefined;
      if (shouldSync) {
        const storeSceneNodes = useCitiesStore.getState().sceneNodes;
        const newSceneNodes = [...storeSceneNodes];
        let changed = false;
        for (const [field, [schemaType, propKey]] of Object.entries(FIELD_TO_NODE)) {
          if (!(field in updates)) continue;
          const idx = newSceneNodes.findIndex(n => n.schemaType === schemaType);
          if (idx === -1) continue;
          const node = newSceneNodes[idx];
          if (node.values[propKey] !== updates[field]) {
            newSceneNodes[idx] = {
              ...node,
              values: { ...node.values, [propKey]: updates[field] },
            };
            changed = true;
          }
        }
        if (changed) {
          nextSceneNodes = newSceneNodes;
          lastSyncAt = now;
        }
      }

      // Paso 1: single setState per tick, coalescing the animated fields and
      // (when throttle permits) the sceneNodes mirror in one Zustand notification.
      if (nextSceneNodes) {
        useCitiesStore.setState({ ...updates, sceneNodes: nextSceneNodes });
      } else {
        useCitiesStore.setState(updates);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    timeOfDay,
    settledLat,
    settledLon,
    simulationDate,
    // atmosphereParams is a useMemo result that only changes when any of the
    // individual fields (including apFogColor, apFogDensity, toneMappingExposure,
    // vignetteIntensity) change. Using it as a proxy avoids listing each one.

    atmosphereParams,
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
