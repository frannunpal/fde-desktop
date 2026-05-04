/**
 * useRenderState - Unified render state hook
 *
 * Single source of truth for all render parameters.
 * Theatre OFF: useDayNightCycle updates store.render
 * Theatre ON: useTheatreRender updates store.render
 *
 * All components should read from this hook, not from separate sources.
 *
 * @see docs/plans/render-state-unification.md
 */

import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

/**
 * Hook that provides the current render state.
 *
 * This is the ONLY hook components should use to read render state.
 * It abstracts away whether Theatre is ON or OFF.
 *
 * @returns Current render state with all lighting, sky, fog, and camera params
 */
export function useRenderState() {
  return useCitiesStore(state => state.render);
}

/**
 * Hook for updating render state.
 * Used by useDayNightCycle (Theatre OFF) and useTheatreRender (Theatre ON).
 *
 * @returns updateRender function
 */
export function useUpdateRender() {
  return useCitiesStore(state => state.updateRender);
}
