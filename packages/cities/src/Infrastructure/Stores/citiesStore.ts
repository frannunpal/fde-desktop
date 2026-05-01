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
import {
  DEFAULT_Z_LEVELS,
  DEFAULT_ROAD_WIDTHS,
  DEFAULT_MATERIAL_PROPS,
  ENVIRONMENT_PRESETS,
  DEFAULT_ENVIRONMENT_PRESET_INDEX,
} from '../../Shared/Constants';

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
  /** Show bounding box around selected scene object (0=off, 1=on) — Theatre Debug group */
  showBoundingBox: number;
  /** Show wireframe overlay on all meshes (0=off, 1=on) — Theatre Debug group */
  showWireframe: number;

  // --- Day/Night Cycle ---
  /** Use real-time clock instead of manual timeOfDay */
  useRealTime: boolean;
  /** Hour of day (0-24, fractional) for manual mode */
  timeOfDay: number;
  /** Speed multiplier for time simulation (1 = real-time, 60 = 1 min = 1 hour) */
  timeSpeed: number;

  // --- Z Layers (terrain z-positions) ---
  zGround: number;
  zParks: number;
  zSea: number;
  zRiver: number;
  zMinorRoads: number;
  zMajorRoads: number;
  zMainRoads: number;
  zBuildingsOffset: number;

  // --- Road Widths ---
  roadWidthMain: number;
  roadWidthMajor: number;
  roadWidthMinor: number;

  // --- Per-material PBR properties ---
  buildingRoughness: number;
  buildingMetalness: number;
  seaRoughness: number;
  seaMetalness: number;
  parksRoughness: number;
  parksMetalness: number;
  riverRoughness: number;
  riverMetalness: number;
  roadRoughness: number;
  roadMetalness: number;

  // --- Environment Preset Index (numeric, maps to ENVIRONMENT_PRESETS array) ---
  environmentPresetIndex: number;

  // --- Sky atmosphere ---
  skyTurbidity: number;
  skyRayleigh: number;
  skyMieCoefficient: number;
  skyMieDirectionalG: number;

  // --- Camera ---
  cameraFov: number;
  cameraNear: number;
  cameraFar: number;
  orbitMinDistance: number;
  orbitMaxDistance: number;

  // --- Post-processing ---
  fogDensity: number;
  fogColorR: number;
  fogColorG: number;
  fogColorB: number;
  toneMappingExposure: number;
  vignetteIntensity: number;
  vignetteOffset: number;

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
  setShowBoundingBox: (v: number) => void;
  setShowWireframe: (v: number) => void;

  // Day/Night Cycle
  setUseRealTime: (v: boolean) => void;
  setTimeOfDay: (v: number) => void;
  setTimeSpeed: (v: number) => void;

  // Z Layers
  setZGround: (v: number) => void;
  setZParks: (v: number) => void;
  setZSea: (v: number) => void;
  setZRiver: (v: number) => void;
  setZMinorRoads: (v: number) => void;
  setZMajorRoads: (v: number) => void;
  setZMainRoads: (v: number) => void;
  setZBuildingsOffset: (v: number) => void;

  // Road Widths
  setRoadWidthMain: (v: number) => void;
  setRoadWidthMajor: (v: number) => void;
  setRoadWidthMinor: (v: number) => void;

  // Per-material PBR
  setBuildingRoughness: (v: number) => void;
  setBuildingMetalness: (v: number) => void;
  setSeaRoughness: (v: number) => void;
  setSeaMetalness: (v: number) => void;
  setParksRoughness: (v: number) => void;
  setParksMetalness: (v: number) => void;
  setRiverRoughness: (v: number) => void;
  setRiverMetalness: (v: number) => void;
  setRoadRoughness: (v: number) => void;
  setRoadMetalness: (v: number) => void;

  /** Atomically updates both environmentPresetIndex and environmentPreset string */
  setEnvironmentPresetIndex: (index: number) => void;

  // Sky
  setSkyTurbidity: (v: number) => void;
  setSkyRayleigh: (v: number) => void;
  setSkyMieCoefficient: (v: number) => void;
  setSkyMieDirectionalG: (v: number) => void;

  // Camera
  setCameraFov: (v: number) => void;
  setCameraNear: (v: number) => void;
  setCameraFar: (v: number) => void;
  setOrbitMinDistance: (v: number) => void;
  setOrbitMaxDistance: (v: number) => void;

  // Post-processing
  setFogDensity: (v: number) => void;
  setFogColorR: (v: number) => void;
  setFogColorG: (v: number) => void;
  setFogColorB: (v: number) => void;
  setToneMappingExposure: (v: number) => void;
  setVignetteIntensity: (v: number) => void;
  setVignetteOffset: (v: number) => void;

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
  showBoundingBox: 1,
  showWireframe: 0,

  // Day/Night Cycle
  useRealTime: true,
  timeOfDay: 12, // Noon
  timeSpeed: 1,

  // Z Layers
  zGround: DEFAULT_Z_LEVELS.ground,
  zParks: DEFAULT_Z_LEVELS.parks,
  zSea: DEFAULT_Z_LEVELS.sea,
  zRiver: DEFAULT_Z_LEVELS.river,
  zMinorRoads: DEFAULT_Z_LEVELS.minorRoads,
  zMajorRoads: DEFAULT_Z_LEVELS.majorRoads,
  zMainRoads: DEFAULT_Z_LEVELS.mainRoads,
  zBuildingsOffset: DEFAULT_Z_LEVELS.buildingsOffset,

  // Road Widths
  roadWidthMain: DEFAULT_ROAD_WIDTHS.main,
  roadWidthMajor: DEFAULT_ROAD_WIDTHS.major,
  roadWidthMinor: DEFAULT_ROAD_WIDTHS.minor,

  // Per-material PBR
  buildingRoughness: DEFAULT_MATERIAL_PROPS.buildingRoughness,
  buildingMetalness: DEFAULT_MATERIAL_PROPS.buildingMetalness,
  seaRoughness: DEFAULT_MATERIAL_PROPS.seaRoughness,
  seaMetalness: DEFAULT_MATERIAL_PROPS.seaMetalness,
  parksRoughness: DEFAULT_MATERIAL_PROPS.parksRoughness,
  parksMetalness: DEFAULT_MATERIAL_PROPS.parksMetalness,
  riverRoughness: DEFAULT_MATERIAL_PROPS.riverRoughness,
  riverMetalness: DEFAULT_MATERIAL_PROPS.riverMetalness,
  roadRoughness: DEFAULT_MATERIAL_PROPS.roadRoughness,
  roadMetalness: DEFAULT_MATERIAL_PROPS.roadMetalness,

  // Environment Preset Index
  environmentPresetIndex: DEFAULT_ENVIRONMENT_PRESET_INDEX,

  // Sky atmosphere
  skyTurbidity: 8,
  skyRayleigh: 0.5,
  skyMieCoefficient: 0.005,
  skyMieDirectionalG: 0.8,

  // Camera
  cameraFov: 45,
  cameraNear: 0.1,
  cameraFar: 10000,
  orbitMinDistance: 10,
  orbitMaxDistance: 10000,

  // Post-processing
  fogDensity: 0,
  fogColorR: 0.53,
  fogColorG: 0.81,
  fogColorB: 0.92,
  toneMappingExposure: 1.0,
  vignetteIntensity: 0,
  vignetteOffset: 0.5,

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
 setShowBoundingBox: (showBoundingBox: number) => set({ showBoundingBox }),
 setShowWireframe: (showWireframe: number) => set({ showWireframe }),

 // Day/Night Cycle
 setUseRealTime: (useRealTime: boolean) => set({ useRealTime }),
 setTimeOfDay: (timeOfDay: number) => set({ timeOfDay }),
 setTimeSpeed: (timeSpeed: number) => set({ timeSpeed }),

      // Z Layers
      setZGround: (zGround: number) => set({ zGround }),
      setZParks: (zParks: number) => set({ zParks }),
      setZSea: (zSea: number) => set({ zSea }),
      setZRiver: (zRiver: number) => set({ zRiver }),
      setZMinorRoads: (zMinorRoads: number) => set({ zMinorRoads }),
      setZMajorRoads: (zMajorRoads: number) => set({ zMajorRoads }),
      setZMainRoads: (zMainRoads: number) => set({ zMainRoads }),
      setZBuildingsOffset: (zBuildingsOffset: number) => set({ zBuildingsOffset }),

      // Road Widths
      setRoadWidthMain: (roadWidthMain: number) => set({ roadWidthMain }),
      setRoadWidthMajor: (roadWidthMajor: number) => set({ roadWidthMajor }),
      setRoadWidthMinor: (roadWidthMinor: number) => set({ roadWidthMinor }),

      // Per-material PBR
      setBuildingRoughness: (buildingRoughness: number) => set({ buildingRoughness }),
      setBuildingMetalness: (buildingMetalness: number) => set({ buildingMetalness }),
      setSeaRoughness: (seaRoughness: number) => set({ seaRoughness }),
      setSeaMetalness: (seaMetalness: number) => set({ seaMetalness }),
      setParksRoughness: (parksRoughness: number) => set({ parksRoughness }),
      setParksMetalness: (parksMetalness: number) => set({ parksMetalness }),
      setRiverRoughness: (riverRoughness: number) => set({ riverRoughness }),
      setRiverMetalness: (riverMetalness: number) => set({ riverMetalness }),
      setRoadRoughness: (roadRoughness: number) => set({ roadRoughness }),
      setRoadMetalness: (roadMetalness: number) => set({ roadMetalness }),

      // Environment Preset Index — atomically updates both index and string
      setEnvironmentPresetIndex: (index: number) => {
        const clamped = Math.max(0, Math.min(ENVIRONMENT_PRESETS.length - 1, Math.round(index)));
        set({ environmentPresetIndex: clamped, environmentPreset: ENVIRONMENT_PRESETS[clamped] });
      },

      // Sky
      setSkyTurbidity: (skyTurbidity: number) => set({ skyTurbidity }),
      setSkyRayleigh: (skyRayleigh: number) => set({ skyRayleigh }),
      setSkyMieCoefficient: (skyMieCoefficient: number) => set({ skyMieCoefficient }),
      setSkyMieDirectionalG: (skyMieDirectionalG: number) => set({ skyMieDirectionalG }),

      // Camera
      setCameraFov: (cameraFov: number) => set({ cameraFov }),
      setCameraNear: (cameraNear: number) => set({ cameraNear }),
      setCameraFar: (cameraFar: number) => set({ cameraFar }),
      setOrbitMinDistance: (orbitMinDistance: number) => set({ orbitMinDistance }),
      setOrbitMaxDistance: (orbitMaxDistance: number) => set({ orbitMaxDistance }),

      // Post-processing
      setFogDensity: (fogDensity: number) => set({ fogDensity }),
      setFogColorR: (fogColorR: number) => set({ fogColorR }),
      setFogColorG: (fogColorG: number) => set({ fogColorG }),
      setFogColorB: (fogColorB: number) => set({ fogColorB }),
      setToneMappingExposure: (toneMappingExposure: number) => set({ toneMappingExposure }),
      setVignetteIntensity: (vignetteIntensity: number) => set({ vignetteIntensity }),
      setVignetteOffset: (vignetteOffset: number) => set({ vignetteOffset }),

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
        showBoundingBox: state.showBoundingBox,
        showWireframe: state.showWireframe,
        // Z Layers
        zGround: state.zGround,
        zParks: state.zParks,
        zSea: state.zSea,
        zRiver: state.zRiver,
        zMinorRoads: state.zMinorRoads,
        zMajorRoads: state.zMajorRoads,
        zMainRoads: state.zMainRoads,
        zBuildingsOffset: state.zBuildingsOffset,
        // Road Widths
        roadWidthMain: state.roadWidthMain,
        roadWidthMajor: state.roadWidthMajor,
        roadWidthMinor: state.roadWidthMinor,
        // Per-material PBR
        buildingRoughness: state.buildingRoughness,
        buildingMetalness: state.buildingMetalness,
        seaRoughness: state.seaRoughness,
        seaMetalness: state.seaMetalness,
        parksRoughness: state.parksRoughness,
        parksMetalness: state.parksMetalness,
        riverRoughness: state.riverRoughness,
        riverMetalness: state.riverMetalness,
        roadRoughness: state.roadRoughness,
        roadMetalness: state.roadMetalness,
        // Environment Preset Index
        environmentPresetIndex: state.environmentPresetIndex,
        // Sky
        skyTurbidity: state.skyTurbidity,
        skyRayleigh: state.skyRayleigh,
        skyMieCoefficient: state.skyMieCoefficient,
        skyMieDirectionalG: state.skyMieDirectionalG,
        // Camera
        cameraFov: state.cameraFov,
        cameraNear: state.cameraNear,
        cameraFar: state.cameraFar,
        orbitMinDistance: state.orbitMinDistance,
        orbitMaxDistance: state.orbitMaxDistance,
        // Post-processing
        fogDensity: state.fogDensity,
        fogColorR: state.fogColorR,
        fogColorG: state.fogColorG,
        fogColorB: state.fogColorB,
        toneMappingExposure: state.toneMappingExposure,
 vignetteIntensity: state.vignetteIntensity,
 vignetteOffset: state.vignetteOffset,
 // Day/Night Cycle
 useRealTime: state.useRealTime,
 timeOfDay: state.timeOfDay,
 timeSpeed: state.timeSpeed,
 }),
 },
 ),
);
