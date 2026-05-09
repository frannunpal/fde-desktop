/**
 * Cities Redux Actions — Action types + creators
 */

export const SET_SEED = 'cities/SET_SEED';
export const SET_VIEW_MODE = 'cities/SET_VIEW_MODE';
export const SET_TIME_OF_DAY = 'cities/SET_TIME_OF_DAY';
export const GENERATION_START = 'cities/GENERATION_START';
export const GENERATION_PROGRESS = 'cities/GENERATION_PROGRESS';
export const GENERATION_DONE = 'cities/GENERATION_DONE';
export const GENERATION_ERROR = 'cities/GENERATION_ERROR';
export const RESET_GENERATION = 'cities/RESET_GENERATION';
export const SELECT_BUILDING = 'cities/SELECT_BUILDING';
export const HOVER_BUILDING = 'cities/HOVER_BUILDING';

export const setSeed = (seed: string) => ({ type: SET_SEED, payload: seed });
export const setViewMode = (mode: '2d' | '3d' | '3d-sun') => ({
  type: SET_VIEW_MODE,
  payload: mode,
});
export const setTimeOfDay = (t: number) => ({ type: SET_TIME_OF_DAY, payload: t });
export const generationStart = () => ({ type: GENERATION_START });
export const generationProgress = (phase: string, progress: number) => ({
  type: GENERATION_PROGRESS,
  payload: { phase, progress },
});
export const generationDone = (buildings: any[], lights: any[]) => ({
  type: GENERATION_DONE,
  payload: { buildings, streetLights: lights },
});
export const generationError = (error: string) => ({ type: GENERATION_ERROR, payload: error });
export const resetGeneration = () => ({ type: RESET_GENERATION });
export const selectBuilding = (id: string | null) => ({ type: SELECT_BUILDING, payload: id });
export const hoverBuilding = (id: string | null) => ({ type: HOVER_BUILDING, payload: id });
