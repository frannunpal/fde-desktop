/**
 * Cities Redux Reducer — mirror of Zustand citiesStore logic
 */

import type { CitiesReduxState, GenerationHistoryEntry } from './types';
import {
  SET_SEED,
  SET_VIEW_MODE,
  SET_TIME_OF_DAY,
  GENERATION_START,
  GENERATION_PROGRESS,
  GENERATION_DONE,
  GENERATION_ERROR,
  RESET_GENERATION,
  SELECT_BUILDING,
  HOVER_BUILDING,
} from './citiesActions';

export const initialCitiesState: CitiesReduxState = {
  seed: 'default-city',
  viewMode: '3d',
  colorSchemeId: 'default',
  useRandomSeed: false,
  geoCoordinates: null,
  geoCoordinatesOverride: false,

  roadsConfig: {
    main: { dsep: 400, dtest: 200, dlookahead: 500 },
    major: { dsep: 100, dtest: 30, dlookahead: 200 },
    minor: { dsep: 20, dtest: 15, dlookahead: 40 },
  },
  coastlineConfig: { enabled: true, noise: { enabled: true, size: 200, angle: 30 } },
  riverConfig: {
    enabled: true,
    noise: { enabled: true, size: 100, angle: 45 },
    bankSize: 10,
    size: 5,
  },
  parksConfig: {
    enabled: true,
    numBigParks: 3,
    numSmallParks: 0,
    clusterBigParks: false,
    minParkArea: 50,
  },
  buildingsConfig: {
    maxLength: 20,
    minArea: 50,
    shrinkSpacing: 4,
    chanceNoDivide: 0.5,
    maxDivisions: 3,
  },
  seedDerivedFromParams: false,
  generationHistory: [],

  timeOfDay: 12,
  useRealTime: true,
  timeSpeed: 1,

  debugShowTensors: true,
  debugShowCenters: true,
  debugShowGridLines: false,
  tensorSpacing: 50,
  showPerfOverlay: false,
  showBoundingBox: true,
  showWireframe: false,
  enableShadows: false,

  generation: { status: 'idle', phase: 'initializing', progress: 0, error: null },
  buildings: [],
  streetLights: [],
  selectedBuildingId: null,
  hoveredBuildingId: null,
  highlightedNeighborhoodId: null,
};

export function citiesReducer(
  state: CitiesReduxState = initialCitiesState,
  action: { type: string; payload?: any },
): CitiesReduxState {
  switch (action.type) {
    case SET_SEED:
      return { ...state, seed: action.payload, seedDerivedFromParams: false };
    case SET_VIEW_MODE:
      return { ...state, viewMode: action.payload };
    case SET_TIME_OF_DAY:
      return { ...state, timeOfDay: action.payload };

    case GENERATION_START:
      return {
        ...state,
        generation: { status: 'generating', phase: 'initializing', progress: 0, error: null },
      };
    case GENERATION_PROGRESS:
      return {
        ...state,
        generation: {
          ...state.generation,
          phase: action.payload.phase,
          progress: action.payload.progress,
        },
      };
    case GENERATION_DONE: {
      const historyEntry: GenerationHistoryEntry = {
        seed: state.seed,
        timestamp: Date.now(),
        derivedFromParams: state.seedDerivedFromParams,
      };
      const filtered = state.generationHistory.filter(h => h.seed !== state.seed);
      return {
        ...state,
        generation: { status: 'done', phase: 'complete', progress: 1, error: null },
        buildings: action.payload.buildings,
        streetLights: action.payload.streetLights,
        selectedBuildingId: null,
        hoveredBuildingId: null,
        highlightedNeighborhoodId: null,
        generationHistory: [historyEntry, ...filtered].slice(0, 20),
      };
    }
    case GENERATION_ERROR:
      return {
        ...state,
        generation: { ...state.generation, status: 'error', error: action.payload },
      };
    case RESET_GENERATION:
      return {
        ...state,
        generation: { status: 'idle', phase: 'initializing', progress: 0, error: null },
        buildings: [],
        streetLights: [],
      };

    case SELECT_BUILDING:
      return { ...state, selectedBuildingId: action.payload };
    case HOVER_BUILDING:
      return { ...state, hoveredBuildingId: action.payload };

    default:
      return state;
  }
}
