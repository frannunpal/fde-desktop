/**
 * useDayNightCycle - React hook for day/night cycle state
 *
 * Provides AtmosphereParams based on the current timeOfDay from the store.
 * Returns interpolated values between the 9 day phases.
 *
 * @see PLAN-3D-Refinado.md - FASE 3: Presentation Hooks
 */

import { useMemo } from 'react'
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore'
import { DayNightCycleService } from '../../Application/Services/DayNightCycleService'
import type { AtmosphereParams, DayPhase } from '../../Shared/Types/scene3d'

/**
 * Day/night cycle state
 */
export interface UseDayNightCycleReturn {
  /** Current hour (0-24) */
  timeOfDay: number
  /** Current phase name */
  phase: DayPhase
  /** Whether it's daytime (sun is above horizon) */
  isDay: boolean
  /** Whether to use real-time clock */
  useRealTime: boolean
  /** Time simulation speed multiplier */
  timeSpeed: number
  /** Interpolated atmosphere parameters */
  atmosphereParams: AtmosphereParams
  /** Sun position (azimuth, elevation in degrees) - will be calculated by SunCalculationService */
  sunPosition: {
    azimuth: number
    elevation: number
  }
}

/**
 * Determine if it's daytime based on phase
 */
function isDayByPhase(phase: DayPhase): boolean {
  return phase !== 'night' &&
         phase !== 'astronomical-dawn' &&
         phase !== 'dusk'
}

/**
 * Hook for accessing day/night cycle state
 *
 * Returns interpolated atmosphere parameters based on timeOfDay.
 */
export function useDayNightCycle(): UseDayNightCycleReturn {
  const timeOfDay = useCitiesStore(s => s.timeOfDay)
  const useRealTime = useCitiesStore(s => s.useRealTime)
  const timeSpeed = useCitiesStore(s => s.timeSpeed)
  const sunAngle = useCitiesStore(s => s.sunAngle)
  const sunElevation = useCitiesStore(s => s.sunElevation)

  // Calculate current phase and atmosphere params
  const cycleState = useMemo(() => {
    const result = DayNightCycleService.getAtmosphereParams(timeOfDay)
    const phase = result.phase

    return {
      phase,
      isDay: isDayByPhase(phase),
      atmosphereParams: result,
    }
  }, [timeOfDay])

  return {
    timeOfDay,
    phase: cycleState.phase,
    isDay: cycleState.isDay,
    useRealTime,
    timeSpeed,
    atmosphereParams: cycleState.atmosphereParams,
    sunPosition: {
      azimuth: sunAngle,
      elevation: sunElevation,
    },
  }
}

/**
 * Get the current day phase from time of day
 *
 * Utility function for one-off phase lookups
 */
export function getDayPhaseFromTime(timeOfDay: number): DayPhase {
  return DayNightCycleService.getAtmosphereParams(timeOfDay).phase
}

/**
 * Check if it's night time
 */
export function isNightTime(timeOfDay: number): boolean {
  const phase = getDayPhaseFromTime(timeOfDay)
  return phase === 'night' || phase === 'astronomical-dawn' || phase === 'dusk'
}

/**
 * Check if sun is below horizon
 */
export function isSunBelowHorizon(timeOfDay: number): boolean {
  // Before 6am or at/after 8pm (dusk starts at 20)
  return timeOfDay < 6 || timeOfDay >= 20
}