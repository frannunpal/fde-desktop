/**
 * Cities Store - Zustand store with persistence
 *
 * Uses persist middleware to save UI state to localStorage.
 * Generation state is not persisted (runtime only).
 *
 * @see ACTION_PLAN.md - Fase 9
 * @see packages/core/src/stores/desktopStore.ts for pattern reference
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Building } from '../../Domain/Entities';
import type { TensorField } from '../../Domain/Geometry/TensorField';
import type {
  GeneratedMapData,
  GenerationPhase,
  RoadsConfig,
  ParksConfig,
  BuildingsConfig,
  CoastlineConfig,
  RiverConfig,
} from '../../Application/Ports/IMapGenerator';
import { seedToCoordinates } from '../../Application/UseCases/GeoCoordinates';

// ============================================================================
// Generation Params Defaults
// ============================================================================

export const DEFAULT_ROADS_CONFIG: RoadsConfig = {
  main: { dsep: 400, dtest: 200, dlookahead: 500 },
  major: { dsep: 100, dtest: 30, dlookahead: 200 },
  minor: { dsep: 20, dtest: 15, dlookahead: 40 },
};

export const DEFAULT_COASTLINE_CONFIG: CoastlineConfig = {
  enabled: true,
  noise: { enabled: true, size: 200, angle: 30 },
};

export const DEFAULT_RIVER_CONFIG: RiverConfig = {
  enabled: true,
  noise: { enabled: true, size: 100, angle: 45 },
  bankSize: 10,
  size: 5,
};

export const DEFAULT_PARKS_CONFIG: ParksConfig = {
  enabled: true,
  numBigParks: 3,
  numSmallParks: 0,
  clusterBigParks: false,
  minParkArea: 50,
};

export const DEFAULT_BUILDINGS_CONFIG: BuildingsConfig = {
  maxLength: 20,
  minArea: 50,
  shrinkSpacing: 4,
  chanceNoDivide: 0.5, // 50% chance to skip subdivision → fewer, larger buildings
  maxDivisions: 3, // Limit recursion depth to prevent memory issues
};

/**
 * Hash a generation params object to produce a stable seed string.
 * Uses a simple djb2-style hash encoded as a base-36 string prefixed with "p-".
 * This lets users identify which param set they're using.
 */
function paramsToSeed(
  roads: RoadsConfig,
  coastline: CoastlineConfig,
  river: RiverConfig,
  parks: ParksConfig,
  buildings: BuildingsConfig,
): string {
  const str = JSON.stringify({ roads, coastline, river, parks, buildings });
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) >>> 0;
  }
  return `p-${hash.toString(36)}`;
}

// ============================================================================
// Types
// ============================================================================

/**
 * Generation state (runtime, not persisted)
 */
export interface GenerationState {
  status: 'idle' | 'generating' | 'done' | 'error';
  phase: GenerationPhase;
  progress: number;
  error: string | null;
}

/**
 * Generation history entry
 */
export interface GenerationHistoryEntry {
  seed: string;
  timestamp: number;
  derivedFromParams: boolean;
}

/**
 * Full store state
 */
export interface CitiesState {
  // Persisted state
  seed: string;
  viewMode: '2d' | '3d' | 'debug';
  colorSchemeId: string;
  useRandomSeed: boolean;
  debugShowTensors: boolean;
  debugShowCenters: boolean;
  debugShowGridLines: boolean;
  tensorSpacing: number;

  // Generation params (persisted) — editing these derives a new seed
  roadsConfig: RoadsConfig;
  coastlineConfig: CoastlineConfig;
  riverConfig: RiverConfig;
  parksConfig: ParksConfig;
  buildingsConfig: BuildingsConfig;
  /**
   * Whether the current seed was derived from params (true)
   * or typed manually by the user (false).
   * When true, changing params updates the seed automatically.
   */
  seedDerivedFromParams: boolean;

  /** History of generated seeds (max 20 entries, FIFO) */
  generationHistory: GenerationHistoryEntry[];

  /** Geographic coordinates derived from seed or set by user */
  geoCoordinates: { lat: number; lon: number } | null;
  /** True if user manually edited coordinates */
  geoCoordinatesOverride: boolean;

  /** Sun azimuth angle (0-360°, 0=North, 90=East, 180=South, 270=West) — defaults must match theatreSchema.getDefaultValues() */
  sunAngle: number;
  /** Sun elevation angle (0-90°, 0=horizon, 90=zenith) — defaults must match theatreSchema.getDefaultValues() */
  sunElevation: number;
  /** Ambient light intensity (0-3) — defaults must match theatreSchema.getDefaultValues() */
  ambientIntensity: number;
  /** Directional (sun) light intensity (0-3) — defaults must match theatreSchema.getDefaultValues() */
  directionalIntensity: number;
  /** HDR environment preset for 3D view (drei Environment presets) */
  environmentPreset: string;
  /** Show performance overlay in 3D view */
  showPerfOverlay: boolean;
  /** Show Theatre.js visual editor — dev-only, NOT persisted */
  showTheatreEditor: boolean;

  // Runtime state
  generation: GenerationState;
  mapData: GeneratedMapData | null;
  buildings: Building[];
  tensorField: TensorField | null;
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  /** Currently highlighted neighborhood for visual feedback */
  highlightedNeighborhoodId: string | null;
}

/**
 * Store actions
 */
export interface CitiesActions {
  // Persisted state setters
  /** Set seed manually (marks seedDerivedFromParams = false) */
  setSeed: (seed: string) => void;
  setViewMode: (viewMode: '2d' | '3d' | 'debug') => void;
  setColorSchemeId: (colorSchemeId: string) => void;
  setUseRandomSeed: (useRandomSeed: boolean) => void;
  setDebugShowTensors: (show: boolean) => void;
  setDebugShowCenters: (show: boolean) => void;
  setDebugShowGridLines: (show: boolean) => void;
  setTensorSpacing: (spacing: number) => void;

  // Generation params setters (each one derives a new seed)
  setRoadsConfig: (config: RoadsConfig) => void;
  setCoastlineConfig: (config: CoastlineConfig) => void;
  setRiverConfig: (config: RiverConfig) => void;
  setParksConfig: (config: ParksConfig) => void;
  setBuildingsConfig: (config: BuildingsConfig) => void;
  /** Reset all generation params to defaults and re-derive seed */
  resetGenerationParams: () => void;

  // Generation state setters
  setGenerationStatus: (status: GenerationState['status']) => void;
  setGenerationPhase: (phase: GenerationPhase, progress: number) => void;
  setGenerationError: (error: string | null) => void;
  setGenerationDone: (
    mapData: GeneratedMapData,
    buildings: Building[],
    tensorField: TensorField | null,
  ) => void;
  setTensorField: (tensorField: TensorField | null) => void;
  resetGeneration: () => void;

  // Building selection
  selectBuilding: (id: string | null) => void;
  hoverBuilding: (id: string | null) => void;

  // Neighborhood highlight
  highlightNeighborhood: (id: string | null) => void;

  // Geographic coordinates
  setGeoCoordinates: (coords: { lat: number; lon: number }) => void;
  resetGeoCoordinates: () => void;

  // Sun position
  setSunAngle: (angle: number) => void;
  setSunElevation: (elevation: number) => void;
  setAmbientIntensity: (intensity: number) => void;
  setDirectionalIntensity: (intensity: number) => void;

  // Environment
  setEnvironmentPreset: (preset: string) => void;
  setShowPerfOverlay: (show: boolean) => void;
  setShowTheatreEditor: (v: boolean) => void;

  // History
  clearHistory: () => void;

  // Reset
  reset: () => void;
}

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_GENERATION: GenerationState = {
  status: 'idle',
  phase: 'initializing',
  progress: 0,
  error: null,
};

const DEFAULT_STATE: CitiesState = {
  // Persisted
  seed: 'default-city',
  viewMode: '2d',
  colorSchemeId: 'default',
  useRandomSeed: false,
  debugShowTensors: true,
  debugShowCenters: true,
  debugShowGridLines: false,
  tensorSpacing: 50,
  seedDerivedFromParams: false,
  generationHistory: [],
  geoCoordinates: null,
  geoCoordinatesOverride: false,
  sunAngle: 225, // SW, dramatic lighting
  sunElevation: 45,
  ambientIntensity: 0.6,
  directionalIntensity: 0.8,
  environmentPreset: 'city',
  showPerfOverlay: false,
  showTheatreEditor: false,

  // Generation params
  roadsConfig: DEFAULT_ROADS_CONFIG,
  coastlineConfig: DEFAULT_COASTLINE_CONFIG,
  riverConfig: DEFAULT_RIVER_CONFIG,
  parksConfig: DEFAULT_PARKS_CONFIG,
  buildingsConfig: DEFAULT_BUILDINGS_CONFIG,

  // Runtime
  generation: DEFAULT_GENERATION,
  mapData: null,
  buildings: [],
  tensorField: null,
  selectedBuildingId: null,
  hoveredBuildingId: null,
  highlightedNeighborhoodId: null,
};

// ============================================================================
// Store
// ============================================================================

export const useCitiesStore = create<CitiesState & CitiesActions>()(
  persist(
    set => ({
      ...DEFAULT_STATE,

      // Persisted state setters
      setSeed: (seed: string) => set({ seed, seedDerivedFromParams: false }),
      setViewMode: (viewMode: '2d' | '3d' | 'debug') => set({ viewMode }),
      setColorSchemeId: (colorSchemeId: string) => set({ colorSchemeId }),
      setUseRandomSeed: (useRandomSeed: boolean) => set({ useRandomSeed }),
      setDebugShowTensors: (debugShowTensors: boolean) => set({ debugShowTensors }),
      setDebugShowCenters: (debugShowCenters: boolean) => set({ debugShowCenters }),
      setDebugShowGridLines: (debugShowGridLines: boolean) => set({ debugShowGridLines }),
      setTensorSpacing: (tensorSpacing: number) => set({ tensorSpacing }),

      // Generation params — each setter derives a new seed from the full params snapshot
      setRoadsConfig: (roadsConfig: RoadsConfig) =>
        set(state => ({
          roadsConfig,
          seedDerivedFromParams: true,
          seed: paramsToSeed(
            roadsConfig,
            state.coastlineConfig,
            state.riverConfig,
            state.parksConfig,
            state.buildingsConfig,
          ),
        })),

      setCoastlineConfig: (coastlineConfig: CoastlineConfig) =>
        set(state => ({
          coastlineConfig,
          seedDerivedFromParams: true,
          seed: paramsToSeed(
            state.roadsConfig,
            coastlineConfig,
            state.riverConfig,
            state.parksConfig,
            state.buildingsConfig,
          ),
        })),

      setRiverConfig: (riverConfig: RiverConfig) =>
        set(state => ({
          riverConfig,
          seedDerivedFromParams: true,
          seed: paramsToSeed(
            state.roadsConfig,
            state.coastlineConfig,
            riverConfig,
            state.parksConfig,
            state.buildingsConfig,
          ),
        })),

      setParksConfig: (parksConfig: ParksConfig) =>
        set(state => ({
          parksConfig,
          seedDerivedFromParams: true,
          seed: paramsToSeed(
            state.roadsConfig,
            state.coastlineConfig,
            state.riverConfig,
            parksConfig,
            state.buildingsConfig,
          ),
        })),

      setBuildingsConfig: (buildingsConfig: BuildingsConfig) =>
        set(state => ({
          buildingsConfig,
          seedDerivedFromParams: true,
          seed: paramsToSeed(
            state.roadsConfig,
            state.coastlineConfig,
            state.riverConfig,
            state.parksConfig,
            buildingsConfig,
          ),
        })),

      resetGenerationParams: () =>
        set({
          roadsConfig: DEFAULT_ROADS_CONFIG,
          coastlineConfig: DEFAULT_COASTLINE_CONFIG,
          riverConfig: DEFAULT_RIVER_CONFIG,
          parksConfig: DEFAULT_PARKS_CONFIG,
          buildingsConfig: DEFAULT_BUILDINGS_CONFIG,
          seedDerivedFromParams: false,
          seed: DEFAULT_STATE.seed,
        }),

      // Generation state setters
      setGenerationStatus: status =>
        set(state => ({
          generation: { ...state.generation, status },
        })),

      setGenerationPhase: (phase, progress) =>
        set(state => ({
          generation: { ...state.generation, phase, progress },
        })),

      setGenerationError: error =>
        set(state => ({
          generation: { ...state.generation, status: 'error', error },
        })),

      setGenerationDone: (mapData, buildings, tensorField) =>
        set(state => {
          // Add current generation to history (max 20 entries, FIFO)
          const newHistoryEntry: GenerationHistoryEntry = {
            seed: state.seed,
            timestamp: Date.now(),
            derivedFromParams: state.seedDerivedFromParams,
          };
          const filteredHistory = state.generationHistory.filter(h => h.seed !== state.seed);
          const updatedHistory = [newHistoryEntry, ...filteredHistory].slice(0, 20);

          // Derive geo coordinates from seed if not overridden by user
          const geoCoordinates = state.geoCoordinatesOverride
            ? state.geoCoordinates
            : seedToCoordinates(state.seed);

          return {
            generation: { status: 'done', phase: 'complete', progress: 1, error: null },
            mapData,
            buildings,
            tensorField,
            selectedBuildingId: null,
            hoveredBuildingId: null,
            highlightedNeighborhoodId: null,
            generationHistory: updatedHistory,
            geoCoordinates,
          };
        }),

      setTensorField: (tensorField: TensorField | null) => set({ tensorField }),

      resetGeneration: () =>
        set({
          generation: DEFAULT_GENERATION,
          mapData: null,
          buildings: [],
          tensorField: null,
          selectedBuildingId: null,
          hoveredBuildingId: null,
        }),

      // Building selection
      selectBuilding: (selectedBuildingId: string | null) => set({ selectedBuildingId }),
      hoverBuilding: (hoveredBuildingId: string | null) => set({ hoveredBuildingId }),

      // Neighborhood highlight
      highlightNeighborhood: (highlightedNeighborhoodId: string | null) =>
        set({ highlightedNeighborhoodId }),

      // Geographic coordinates
      setGeoCoordinates: (geoCoordinates: { lat: number; lon: number }) =>
        set({ geoCoordinates, geoCoordinatesOverride: true }),

      resetGeoCoordinates: () => set({ geoCoordinates: null, geoCoordinatesOverride: false }),

      // Sun position
      setSunAngle: (sunAngle: number) => set({ sunAngle }),
      setSunElevation: (sunElevation: number) => set({ sunElevation }),
      setAmbientIntensity: (ambientIntensity: number) => set({ ambientIntensity }),
      setDirectionalIntensity: (directionalIntensity: number) => set({ directionalIntensity }),

      // Environment
      setEnvironmentPreset: (environmentPreset: string) => set({ environmentPreset }),
      setShowPerfOverlay: (showPerfOverlay: boolean) => set({ showPerfOverlay }),
      setShowTheatreEditor: (showTheatreEditor: boolean) => set({ showTheatreEditor }),

      // History
      clearHistory: () => set({ generationHistory: [] }),

      // Reset
      reset: () => set(DEFAULT_STATE),
    }),
    {
      name: 'cities-store',
      storage: createJSONStorage(() => {
        // Handle environments where localStorage is not available (test env, SSR, etc.)
        if (typeof localStorage === 'undefined') {
          // Return a noop storage that doesn't persist
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return localStorage;
      }),
      // Only persist UI preferences and generation params, not runtime data
      partialize: state => ({
        seed: state.seed,
        viewMode: state.viewMode,
        colorSchemeId: state.colorSchemeId,
        useRandomSeed: state.useRandomSeed,
        debugShowTensors: state.debugShowTensors,
        debugShowCenters: state.debugShowCenters,
        debugShowGridLines: state.debugShowGridLines,
        tensorSpacing: state.tensorSpacing,
        seedDerivedFromParams: state.seedDerivedFromParams,
        roadsConfig: state.roadsConfig,
        coastlineConfig: state.coastlineConfig,
        riverConfig: state.riverConfig,
        parksConfig: state.parksConfig,
        buildingsConfig: state.buildingsConfig,
        generationHistory: state.generationHistory,
        geoCoordinates: state.geoCoordinates,
        geoCoordinatesOverride: state.geoCoordinatesOverride,
        sunAngle: state.sunAngle,
        sunElevation: state.sunElevation,
        ambientIntensity: state.ambientIntensity,
        directionalIntensity: state.directionalIntensity,
        environmentPreset: state.environmentPreset,
        showPerfOverlay: state.showPerfOverlay,
      }),
    },
  ),
);
