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
import type {
  BuildingFiltersState,
  BuildingFilterValue,
} from '../../Infrastructure/Adapters/applyBuildingFilters';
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
import type { CityCacheEntry } from '../../Application/Ports/ICityCache';
import { recipeToTensorField } from '../../Application/UseCases/SerializeTensorField';
import { seedToCoordinates } from '../../Application/UseCases/GeoCoordinates';
import { DEFAULT_ROAD_WIDTHS } from '../../Shared/Constants/roadWidths';
import type { SceneNode } from '../../Presentation/SceneGraph/types';
import { getDefaultValues } from '../../Presentation/SceneGraph/sceneElementSchemas';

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
  viewMode: '2d' | '3d';
  colorSchemeId: string;
  useRandomSeed: boolean;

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
  /** Sun light color (hex) derived from altitude via SunCalc — defaults must match theatreSchema.getDefaultValues() */
  sunColor: string;
  /** Ambient light intensity (0-3) — defaults must match theatreSchema.getDefaultValues() */
  ambientIntensity: number;
  /** Directional (sun) light intensity (0-3) — defaults must match theatreSchema.getDefaultValues() */
  directionalIntensity: number;
  /** Base ambient light intensity for <ambientLight> (0-1) */
  baseAmbientIntensity: number;
  /** Base map style */
  mapStyle:
    | 'openfree'
    | 'mapbox_standard'
    | 'mapbox_street'
    | 'mapbox_dark'
    | 'mapbox_satellite'
    | 'cool_custom'
    | 'clean_standard'
    | 'game';

  // --- Day/Night Cycle ---
  /** Use real-time clock instead of manual timeOfDay */
  useRealTime: boolean;
  /** Hour of day (0-24, fractional) for manual mode */
  timeOfDay: number;
  /** Speed multiplier for time simulation (1 = real-time, 60 = 1 min = 1 hour) */
  timeSpeed: number;
  /** Simulation date (ISO string "YYYY-MM-DD") or null to use today's date */
  simulationDate: string | null;
  // --- Live Camera State (bidirectional with Mapbox) ---
  camLat: number;
  camLon: number;
  camZoom: number;
  camPitch: number;
  camBearing: number;

  /** When set, the map should fly to these coords and then clear */
  flyToTarget: {
    longitude: number;
    latitude: number;
    zoom: number;
    pitch: number;
    bearing: number;
  } | null;

  // --- Fog (Theatre.js overrides) ---
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  /** Fog color stored as hex string */
  fogColor: string;

  // --- Post-processing (Theatre.js overrides) ---
  vignetteIntensity: number;
  /** Vignette darkening offset at edges (0-1) */
  vignetteOffset: number;
  toneMappingExposure: number;

  // --- Atmosphere ---
  terrainEnabled: boolean;
  terrainExaggeration: number;

  // --- Road Widths ---
  roadWidthMain: number;
  roadWidthMajor: number;
  roadWidthMinor: number;

  // --- Geometry Layer Opacity ---
  buildingsEnabled: boolean;
  roadsEnabled: boolean;
  parksEnabled: boolean;
  riverEnabled: boolean;
  seaEnabled: boolean;
  /** Color hex for building wireframe lines when wireframe mode is on */
  wireframeColor: string;

  // --- Geometry Layer Opacity ---
  riverOpacity: number;
  parksOpacity: number;
  roadsOpacity: number;
  seaOpacity: number;
  buildingsOpacity: number;

  // Runtime state
  generation: GenerationState;
  mapData: GeneratedMapData | null;
  buildings: Building[];
  tensorField: TensorField | null;
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  /** Currently highlighted neighborhood for visual feedback */
  highlightedNeighborhoodId: string | null;

  /** Building filter state (runtime — resets on reload) */
  buildingFilters: BuildingFiltersState;

  /** Scene graph nodes (schema-driven element tree) */
  sceneNodes: SceneNode[];
}

/**
 * Store actions
 */
export interface CitiesActions {
  // Persisted state setters
  /** Set seed manually (marks seedDerivedFromParams = false) */
  setSeed: (seed: string) => void;
  setViewMode: (viewMode: '2d' | '3d') => void;
  setColorSchemeId: (colorSchemeId: string) => void;
  setUseRandomSeed: (useRandomSeed: boolean) => void;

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
  /** Restore a previously generated city from cache (no re-generation). */
  loadFromCache: (entry: CityCacheEntry) => void;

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
  setSunColor: (color: string) => void;
  setAmbientIntensity: (intensity: number) => void;
  setDirectionalIntensity: (intensity: number) => void;

  // --- Lighting ---
  setBaseAmbientIntensity: (v: number) => void;
  setUseRealTime: (v: boolean) => void;
  setTimeOfDay: (v: number) => void;
  setTimeSpeed: (v: number) => void;
  /** Set simulation date (ISO string) or null to use today */
  setSimulationDate: (v: string | null) => void;
  // --- Live Camera State ---
  setCamLat: (v: number) => void;
  setCamLon: (v: number) => void;
  setCamZoom: (v: number) => void;
  setCamPitch: (v: number) => void;
  setCamBearing: (v: number) => void;
  /** Set flyToTarget to trigger a camera flyTo animation in the map */
  setFlyToTarget: (
    target: {
      longitude: number;
      latitude: number;
      zoom: number;
      pitch: number;
      bearing: number;
    } | null,
  ) => void;

  // Z Layers

  // Road Widths

  // Road Widths
  setRoadWidthMain: (v: number) => void;

  // Per-material PBR

  // --- Fog (Theatre.js overrides) ---
  setFogDensity: (v: number) => void;
  setFogNear: (v: number) => void;
  setFogFar: (v: number) => void;
  setFogColor: (v: string) => void;
  setMapStyle: (v: CitiesState['mapStyle']) => void;
  setVignetteIntensity: (v: number) => void;
  setVignetteOffset: (v: number) => void;
  setToneMappingExposure: (v: number) => void;

  // --- Atmosphere ---
  setTerrainEnabled: (v: boolean) => void;
  setBuildingsEnabled: (v: boolean) => void;
  setRoadsEnabled: (v: boolean) => void;
  setParksEnabled: (v: boolean) => void;
  setRiverEnabled: (v: boolean) => void;
  setSeaEnabled: (v: boolean) => void;
  /** Set wireframe line color hex (e.g. '#4a4a55') */
  setWireframeColor: (v: string) => void;
  setTerrainExaggeration: (v: number) => void;
  // Road Widths

  // --- Geometry Layer Opacity ---
  setRiverOpacity: (v: number) => void;
  setParksOpacity: (v: number) => void;
  setRoadsOpacity: (v: number) => void;
  setSeaOpacity: (v: number) => void;
  setBuildingsOpacity: (v: number) => void;

  // History
  // Reset
  reset: () => void;

  // Building filters
  setBuildingFilter: (key: string, value: BuildingFilterValue) => void;
  resetBuildingFilters: () => void;

  // ── Scene Graph Actions ────────────────────────────────────────
  /** Add a new scene node by schema type */
  addSceneNode: (schemaType: string, label?: string, parentId?: string) => void;
  /** Remove a scene node by id */
  removeSceneNode: (id: string) => void;
  /** Update a single property on a scene node */
  updateNodeProperty: (id: string, key: string, value: unknown) => void;
  /** Toggle enabled/disabled state */
  toggleNode: (id: string) => void;
  /** Move a node to a new index (reorder) */
  moveNode: (id: string, toIndex: number) => void;
  /** Create and populate default scene nodes */
  createDefaultScene: () => void;
  /** Reset a node's values to its schema defaults */
  resetNodeValues: (id: string) => void;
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
  seedDerivedFromParams: false,
  generationHistory: [],
  geoCoordinates: null,
  geoCoordinatesOverride: false,
  sunAngle: 135, // Southeast (135°), mid-morning lighting
  sunElevation: 35, // ~35° elevation = 9:30am, balanced shadows
  sunColor: '#fcf7e7', // warm white mid-morning (synced with elevation)
  ambientIntensity: 0.2, // Baja para no aplanar (research: 0.05-0.2)
  directionalIntensity: 1.5, // Más contraste = más drama (research: 0.5-2.0)
  baseAmbientIntensity: 0.05,
  mapStyle: 'game',

  // Day/Night Cycle
  useRealTime: false,
  timeOfDay: 9.5, // Mid-morning, ~35° elevation
  timeSpeed: 1,
  simulationDate: null,

  // Live camera state
  camLat: 39.4699,
  camLon: -0.3763,
  camZoom: 14,
  camPitch: 45,
  camBearing: 0,
  flyToTarget: null,

  // Z Layers

  // Per-material PBR

  // Camera Orbit

  // Camera Properties — match MapCanvas3D.tsx defaults

  // Camera Pose — null until first OrbitControls movement or scene positioning

  // --- Fog (Theatre.js overrides) ---
  fogDensity: 0.0002,
  fogNear: 50,
  fogFar: 800,
  fogColor: '#f0ece0', // Warm tint for mid-morning (research: sync con hora del día)

  // --- Atmosphere ---
  terrainEnabled: true,
  terrainExaggeration: 1.0,
  // Road Widths
  roadWidthMain: DEFAULT_ROAD_WIDTHS.main,
  roadWidthMajor: DEFAULT_ROAD_WIDTHS.major,
  roadWidthMinor: DEFAULT_ROAD_WIDTHS.minor,
  buildingsEnabled: true,
  roadsEnabled: true,
  parksEnabled: true,
  riverEnabled: true,
  seaEnabled: true,
  wireframeColor: '#4a4a55',
  // --- Post-processing (Theatre.js overrides) ---
  vignetteIntensity: 0.2, // Más sutil en día (research: 0.2 day, 0.6 night)
  vignetteOffset: 0.3,
  toneMappingExposure: 1.2, // Un toque más brillante (research: ACES middleGrey 0.6)

  // Generation params
  roadsConfig: DEFAULT_ROADS_CONFIG,
  coastlineConfig: DEFAULT_COASTLINE_CONFIG,
  riverConfig: DEFAULT_RIVER_CONFIG,
  parksConfig: DEFAULT_PARKS_CONFIG,
  buildingsConfig: DEFAULT_BUILDINGS_CONFIG,

  // Geometry Layer Opacity
  riverOpacity: 1,
  parksOpacity: 1,
  roadsOpacity: 1,
  seaOpacity: 1,
  buildingsOpacity: 1,

  // Runtime
  generation: DEFAULT_GENERATION,
  mapData: null,
  buildings: [],
  tensorField: null,
  selectedBuildingId: null,
  hoveredBuildingId: null,
  highlightedNeighborhoodId: null,
  buildingFilters: {},
  sceneNodes: [],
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
      setViewMode: (viewMode: '2d' | '3d') => set({ viewMode }),
      setColorSchemeId: (colorSchemeId: string) => set({ colorSchemeId }),
      setUseRandomSeed: (useRandomSeed: boolean) => set({ useRandomSeed }),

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
            // Sync camera position to city coordinates so SunCalc lighting uses the new location
            camLat: geoCoordinates?.lat ?? state.camLat,
            camLon: geoCoordinates?.lon ?? state.camLon,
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

      loadFromCache: (entry: CityCacheEntry) =>
        set(state => {
          const newHistoryEntry: GenerationHistoryEntry = {
            seed: entry.seed,
            timestamp: Date.now(),
            derivedFromParams: false,
          };
          const filteredHistory = state.generationHistory.filter(h => h.seed !== entry.seed);
          const updatedHistory = [newHistoryEntry, ...filteredHistory].slice(0, 20);
          const geoCoordinates = state.geoCoordinatesOverride
            ? state.geoCoordinates
            : seedToCoordinates(entry.seed);
          return {
            seed: entry.seed,
            seedDerivedFromParams: false,
            mapData: entry.mapData,
            buildings: entry.buildings,
            tensorField: entry.tensorFieldRecipe
              ? recipeToTensorField(entry.tensorFieldRecipe)
              : null,
            generation: { status: 'done', phase: 'complete', progress: 1, error: null },
            selectedBuildingId: null,
            hoveredBuildingId: null,
            highlightedNeighborhoodId: null,
            generationHistory: updatedHistory,
            geoCoordinates,
            // Sync camera position to city coordinates so SunCalc lighting uses the new location
            camLat: geoCoordinates?.lat ?? state.camLat,
            camLon: geoCoordinates?.lon ?? state.camLon,
          };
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
      setSunColor: (sunColor: string) => set({ sunColor }),
      setAmbientIntensity: (ambientIntensity: number) => set({ ambientIntensity }),
      setDirectionalIntensity: (directionalIntensity: number) => set({ directionalIntensity }),
      setBaseAmbientIntensity: (baseAmbientIntensity: number) => set({ baseAmbientIntensity }),

      setMapStyle: (mapStyle: CitiesState['mapStyle']) => set({ mapStyle }),

      // --- Lighting ---
      setUseRealTime: (useRealTime: boolean) => set({ useRealTime }),
      setTimeOfDay: (timeOfDay: number) => set({ timeOfDay }),
      setTimeSpeed: (timeSpeed: number) => set({ timeSpeed }),
      setSimulationDate: (simulationDate: string | null) => set({ simulationDate }),
      // Live camera state
      setCamLat: (camLat: number) => set({ camLat }),
      setCamLon: (camLon: number) => set({ camLon }),
      setCamZoom: (camZoom: number) => set({ camZoom }),
      setCamPitch: (camPitch: number) => set({ camPitch }),
      setCamBearing: (camBearing: number) => set({ camBearing }),
      setFlyToTarget: target => set({ flyToTarget: target }),

      // Z Layers

      // Road Widths

      // Road Widths

      // Per-material PBR

      // Camera Properties

      // Camera Orbit

      // Camera Pose
      // --- Fog (Theatre.js overrides) ---
      setFogDensity: (fogDensity: number) => set({ fogDensity }),
      setFogNear: (fogNear: number) => set({ fogNear }),
      setFogFar: (fogFar: number) => set({ fogFar }),
      setFogColor: (fogColor: string) => set({ fogColor }),

      setVignetteIntensity: (vignetteIntensity: number) => set({ vignetteIntensity }),
      setVignetteOffset: (vignetteOffset: number) => set({ vignetteOffset }),
      setToneMappingExposure: (toneMappingExposure: number) => set({ toneMappingExposure }),

      // --- Atmosphere ---
      setTerrainEnabled: (terrainEnabled: boolean) => set({ terrainEnabled }),
      setTerrainExaggeration: (terrainExaggeration: number) => set({ terrainExaggeration }),
      // Road Widths
      setRoadWidthMain: (roadWidthMain: number) => set({ roadWidthMain }),
      setRoadWidthMajor: (roadWidthMajor: number) => set({ roadWidthMajor }),
      setRoadWidthMinor: (roadWidthMinor: number) => set({ roadWidthMinor }),
      setBuildingsEnabled: (buildingsEnabled: boolean) => set({ buildingsEnabled }),
      setRoadsEnabled: (roadsEnabled: boolean) => set({ roadsEnabled }),
      setParksEnabled: (parksEnabled: boolean) => set({ parksEnabled }),
      setRiverEnabled: (riverEnabled: boolean) => set({ riverEnabled }),
      setSeaEnabled: (seaEnabled: boolean) => set({ seaEnabled }),
      setWireframeColor: (wireframeColor: string) => set({ wireframeColor }),

      // Geometry Layer Opacity
      setRiverOpacity: (riverOpacity: number) => set({ riverOpacity }),
      setParksOpacity: (parksOpacity: number) => set({ parksOpacity }),
      setRoadsOpacity: (roadsOpacity: number) => set({ roadsOpacity }),
      setSeaOpacity: (seaOpacity: number) => set({ seaOpacity }),
      setBuildingsOpacity: (buildingsOpacity: number) => set({ buildingsOpacity }),

      // Reset
      reset: () => set(DEFAULT_STATE),

      // ── Scene Graph Actions ──────────────────────────────────────
      addSceneNode: (schemaType: string, label?: string, parentId?: string) =>
        set(state => {
          const id = `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const defaults = getDefaultValues(schemaType);
          const newNode: SceneNode = {
            id,
            schemaType,
            label: label ?? schemaType,
            enabled: true,
            visible: true,
            values: { ...defaults },
            children: parentId ? undefined : [],
          };
          // Reparent: add to parent's children array
          if (parentId) {
            const updatedNodes = state.sceneNodes.map(n =>
              n.id === parentId ? { ...n, children: [...(n.children ?? []), id] } : n,
            );
            return { sceneNodes: [...updatedNodes, newNode] };
          }
          return { sceneNodes: [...state.sceneNodes, newNode] };
        }),

      removeSceneNode: (id: string) =>
        set(state => ({
          sceneNodes: state.sceneNodes
            .filter(n => n.id !== id)
            .map(n => ({
              ...n,
              children: n.children?.filter(c => c !== id),
            })),
        })),

      updateNodeProperty: (id: string, key: string, value: unknown) =>
        set(state => ({
          sceneNodes: state.sceneNodes.map(n =>
            n.id === id ? { ...n, values: { ...n.values, [key]: value } } : n,
          ),
        })),

      toggleNode: (id: string) =>
        set(state => ({
          sceneNodes: state.sceneNodes.map(n => (n.id === id ? { ...n, enabled: !n.enabled } : n)),
        })),

      moveNode: (id: string, toIndex: number) =>
        set(state => {
          const nodes = [...state.sceneNodes];
          const fromIndex = nodes.findIndex(n => n.id === id);
          if (fromIndex === -1) return state;
          const [moved] = nodes.splice(fromIndex, 1);
          nodes.splice(toIndex, 0, moved);
          return { sceneNodes: nodes };
        }),

      createDefaultScene: () =>
        set(state => {
          if (state.sceneNodes.length > 0) return state;
          const defaults: SceneNode[] = [
            {
              id: 'env-terrain',
              schemaType: 'terrain',
              label: 'Terrain',
              enabled: true,
              visible: true,
              values: getDefaultValues('terrain'),
            },
            {
              id: 'env-fog',
              schemaType: 'fog',
              label: 'Fog',
              enabled: true,
              visible: true,
              values: getDefaultValues('fog'),
            },
            {
              id: 'mesh-buildings',
              schemaType: 'building-mesh',
              label: 'Buildings',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('building-mesh'),
            },
            {
              id: 'mesh-roads',
              schemaType: 'road-mesh',
              label: 'Roads',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('road-mesh'),
            },
            {
              id: 'mesh-parks',
              schemaType: 'park-mesh',
              label: 'Parks',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('park-mesh'),
            },
            {
              id: 'mesh-river',
              schemaType: 'river-mesh',
              label: 'River',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('river-mesh'),
            },
            {
              id: 'mesh-sea',
              schemaType: 'sea-mesh',
              label: 'Sea',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('sea-mesh'),
            },
            {
              id: 'light-ambient',
              schemaType: 'ambient-light',
              label: 'Ambient Light',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('ambient-light'),
            },
            {
              id: 'light-sun',
              schemaType: 'directional-light',
              label: 'Sun',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('directional-light'),
            },
            {
              id: 'effect-vignette',
              schemaType: 'vignette',
              label: 'Vignette',
              enabled: true,
              visible: true,
              values: getDefaultValues('vignette'),
            },
            {
              id: 'effect-tone-mapping',
              schemaType: 'tone-mapping',
              label: 'Tone Mapping',
              enabled: true,
              visible: true,
              values: getDefaultValues('tone-mapping'),
            },
            {
              id: 'light-shadow',
              schemaType: 'shadow-settings',
              label: 'Shadows',
              enabled: true,
              visible: true,
              locked: true,
              values: getDefaultValues('shadow-settings'),
            },
            {
              id: 'cam-main',
              schemaType: 'camera',
              label: 'Camera',
              enabled: true,
              visible: true,
              values: getDefaultValues('camera'),
            },
            {
              id: 'time-main',
              schemaType: 'time-controls',
              label: 'Time Controls',
              enabled: true,
              visible: true,
              values: getDefaultValues('time-controls'),
            },
            {
              id: 'style-main',
              schemaType: 'map-style',
              label: 'Map Style',
              enabled: true,
              visible: true,
              values: getDefaultValues('map-style'),
            },
          ];
          return { sceneNodes: defaults };
        }),

      resetNodeValues: (id: string) =>
        set(state => ({
          sceneNodes: state.sceneNodes.map(n =>
            n.id === id ? { ...n, values: { ...getDefaultValues(n.schemaType) } } : n,
          ),
        })),

      // Building filters
      setBuildingFilter: (key: string, value: BuildingFilterValue) =>
        set(state => ({
          buildingFilters: { ...state.buildingFilters, [key]: value },
        })),
      resetBuildingFilters: () => set({ buildingFilters: {} }),
    }),
    {
      name: 'cities-store',
      version: 5,
      migrate: (persistedState: unknown, version: number) => {
        if (version < 1) {
          // Ensure manual mode + early morning after default changes
          return {
            ...(persistedState as Record<string, unknown>),
            useRealTime: false,
            timeOfDay: 6,
            mapStyle: 'clean_standard',
          } as CitiesState & CitiesActions;
        }
        if (version < 2) {
          // v2: switch default map style to clean_standard and fix orphaned values
          return {
            ...(persistedState as Record<string, unknown>),
            mapStyle: 'clean_standard',
          } as CitiesState & CitiesActions;
        }
        if (version < 3) {
          // v3: add simulationDate field (null = use today's date)
          return {
            ...(persistedState as Record<string, unknown>),
            simulationDate: null,
          } as CitiesState & CitiesActions;
        }
        if (version < 4) {
          // v4: add sceneNodes field (empty array — populated on first theatre use)
          return {
            ...(persistedState as Record<string, unknown>),
            sceneNodes: [],
          } as unknown as CitiesState & CitiesActions;
        }
        if (version < 5) {
          // v5: apply new lighting defaults from Obsidian research
          return {
            ...(persistedState as Record<string, unknown>),
            sunAngle: 135,
            sunElevation: 35,
            sunColor: '#fcf7e7',
            ambientIntensity: 0.2,
            directionalIntensity: 1.5,
            timeOfDay: 9.5,
            fogColor: '#f0ece0',
            vignetteIntensity: 0.2,
            toneMappingExposure: 1.2,
          } as unknown as CitiesState & CitiesActions;
        }
        return persistedState as CitiesState & CitiesActions;
      },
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
        viewMode: state.viewMode,
        sceneNodes: state.sceneNodes,
        seed: state.seed,
        colorSchemeId: state.colorSchemeId,
        useRandomSeed: state.useRandomSeed,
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
        baseAmbientIntensity: state.baseAmbientIntensity,
        mapStyle: state.mapStyle,
        // Z Layers
        // Road Widths

        // Per-material PBR
        // Camera Orbit
        // Camera Properties
        // Camera Pose — survives Theatre toggle and reload
        // Day/Night Cycle
        useRealTime: state.useRealTime,
        timeOfDay: state.timeOfDay,
        timeSpeed: state.timeSpeed,
        simulationDate: state.simulationDate,
        // Live camera state
        camLat: state.camLat,
        camLon: state.camLon,
        camZoom: state.camZoom,
        camPitch: state.camPitch,
        camBearing: state.camBearing,
        // Sky
        // Fog
        fogDensity: state.fogDensity,
        fogNear: state.fogNear,
        fogFar: state.fogFar,
        fogColor: state.fogColor,
        // Atmosphere
        terrainEnabled: state.terrainEnabled,
        terrainExaggeration: state.terrainExaggeration,
        // Road Widths
        roadWidthMain: state.roadWidthMain,
        roadWidthMajor: state.roadWidthMajor,
        roadWidthMinor: state.roadWidthMinor,
        buildingsEnabled: state.buildingsEnabled,
        roadsEnabled: state.roadsEnabled,
        parksEnabled: state.parksEnabled,
        riverEnabled: state.riverEnabled,
        seaEnabled: state.seaEnabled,
        wireframeColor: state.wireframeColor,
        // Post-processing
        vignetteIntensity: state.vignetteIntensity,
        vignetteOffset: state.vignetteOffset,
        toneMappingExposure: state.toneMappingExposure,
        // Geometry Layer Opacity
        riverOpacity: state.riverOpacity,
        parksOpacity: state.parksOpacity,
        roadsOpacity: state.roadsOpacity,
        seaOpacity: state.seaOpacity,
        buildingsOpacity: state.buildingsOpacity,
      }),
    },
  ),
);
