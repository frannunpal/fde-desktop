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
import type { CityCacheEntry } from '../../Application/Ports/ICityCache';
import { recipeToTensorField } from '../../Application/UseCases/SerializeTensorField';
import { seedToCoordinates } from '../../Application/UseCases/GeoCoordinates';
import { DEFAULT_Z_LEVELS } from '../../Shared/Constants/zLevels';
import { DEFAULT_ROAD_WIDTHS } from '../../Shared/Constants/roadWidths';
import { DEFAULT_MATERIAL_PROPS } from '../../Shared/Constants/materialDefaults';
import { DayNightCycleService } from '../../Application/Services/DayNightCycleService';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';
import type { DayPhase } from '../../Shared/Types/scene3d';

// ============================================================================
// Render State
// ============================================================================

/**
 * Unified render state for Theatre ON and OFF.
 *
 * This is the single source of truth for all render parameters.
 * - Theatre OFF: useDayNightCycle updates this via timeOfDay
 * - Theatre ON: useTheatreRender updates this via Theatre controls
 *
 * All components should read from store.render via useRenderState().
 *
 * @see docs/plans/render-state-unification.md
 */
export interface RenderState {
  // === Computed time/timeOfDay ===
  /** Current time of day (0-24) — reflects store.timeOfDay when Theatre OFF */
  timeOfDay: number;
  /** Current day phase */
  phase: DayPhase;
  /** True if it's night time (for bloom intensity) */
  isNight: boolean;
  /** True if sun is below horizon (for stars visibility) */
  isSunBelowHorizon: boolean;

  // === Sun position ===
  /** Sun position as unit-length vector scaled to 40000 (for Three.js Sky shader) */
  sunPosition: [number, number, number];

  // === Sky params (Bruneton/Preetham model) ===
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;

  // === Lighting colors (from day/night cycle based on phase) ===
  /** DirectionalLight color */
  sunColor: string;
  /** DirectionalLight intensity */
  sunIntensity: number;
  /** HemisphereLight sky color */
  skyColor: string;
  /** HemisphereLight ground color */
  groundColor: string;
  /** HemisphereLight intensity */
  hemisphereIntensity: number;

  // === Post-processing ===
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  vignetteIntensity: number;
  toneMappingExposure: number;
  toneMappingWhitePoint: number;

  // === Fog ===
  fogColor: string;
  fogDensity: number;
  fogNear: number;
  fogFar: number;

  // === Window emissive (for procedural building windows) ===
  windowEmissiveColor: string;
  windowEmissiveIntensity: number;
  windowLitFraction: number;

  // === Camera (Theatre.js controls) ===
  /** Camera field of view in degrees */
  cameraFov: number;
  /** Camera near clipping plane */
  cameraNear: number;
  /** Camera far clipping plane */
  cameraFar: number;
  /** OrbitControls minimum zoom distance */
  orbitMinDistance: number;
  /** OrbitControls maximum zoom distance */
  orbitMaxDistance: number;
}

/**
 * Default render state.
 * Matches MapCanvas3D.tsx defaults and theatreSchema defaults.
 */
export const DEFAULT_RENDER_STATE: RenderState = {
  timeOfDay: 12,
  phase: 'midday',
  isNight: false,
  isSunBelowHorizon: false,
  sunPosition: [0, 40000, 0],

  turbidity: 1,
  rayleigh: 0.5,
  mieCoefficient: 0.005,
  mieDirectionalG: 0.8,

  sunColor: '#ffffff',
  sunIntensity: 1.5,
  skyColor: '#87ceeb',
  groundColor: '#5a4030',
  hemisphereIntensity: 0.35,

  bloomIntensity: 0.2,
  bloomThreshold: 0.9,
  bloomRadius: 0.3,
  vignetteIntensity: 0.2,
  toneMappingExposure: 1.0,
  toneMappingWhitePoint: 4.0,

  fogColor: '#aaddff',
  fogDensity: 0.0001,
  fogNear: 50,
  fogFar: 800,

  windowEmissiveColor: '#ffffff',
  windowEmissiveIntensity: 0.0,
  windowLitFraction: 0.0,

  cameraFov: 45,
  cameraNear: 1,
  cameraFar: 10000,
  orbitMinDistance: 10,
  orbitMaxDistance: 10000,
};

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
  /** Base ambient light intensity for <ambientLight> (0-1) */
  baseAmbientIntensity: number;
  /** Shadow map resolution for directional light (512|1024|2048|4096) */
  shadowMapSize: string;
  /** Shadow bias for directional light (negative values reduce acne) */
  shadowBias: number;
  /** Shadow camera frustum half-size (symmetric) */
  shadowCameraSize: number;
  /** Shadow camera far clipping plane */
  shadowCameraFar: number;
  /** Show performance overlay in 3D view */
  showPerfOverlay: boolean;
  /** Show Theatre.js visual editor — dev-only, NOT persisted */
  showTheatreEditor: boolean;
  /** Show bounding box around selected scene object (Theatre Debug group) */
  showBoundingBox: boolean;
  /** Show wireframe overlay on all meshes (Theatre Debug group) */
  showWireframe: boolean;
  /** Enable shadow casting on directional light (Theatre Debug group) */
  enableShadows: boolean;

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

  // --- Camera Orbit ---
  orbitMinDistance: number;
  orbitMaxDistance: number;
  /** OrbitControls damping factor (0-0.2) */
  orbitDampingFactor: number;
  /** OrbitControls max polar angle in radians */
  orbitMaxPolarAngle: number;
  /** OrbitControls min polar angle in radians */
  orbitMinPolarAngle: number;

  // --- Camera Properties ---
  /** Camera field of view in degrees (10-120) */
  cameraFov: number;
  /** Camera near clipping plane (0.1-100) */
  cameraNear: number;
  /** Camera far clipping plane (1000-100000) */
  cameraFar: number;

  // --- Camera Pose (persisted to survive Theatre toggle and reloads) ---
  /** Last known camera world position; null until the user has moved or the scene has positioned the camera. */
  cameraPosition: [number, number, number] | null;
  /** Last known OrbitControls target. */
  cameraTarget: [number, number, number] | null;

  // --- Sky (Theatre.js overrides) ---
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  /** Sky distance for Three.js Sky shader */
  skyDistance: number;

  // --- Stars (Theatre.js overrides) ---
  starsRadius: number;
  starsDepth: number;
  starsCount: number;
  starsFactor: number;
  starsSaturation: number;
  starsSpeed: number;
  /** Stars fade when sun rises */
  starsFade: boolean;

  // --- Fog (Theatre.js overrides) ---
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  /** Fog color stored as hex string */
  fogColor: string;

  // --- Post-processing (Theatre.js overrides) ---
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  /** Bloom luminance smoothing (0-1) */
  bloomLuminanceSmoothing: number;
  /** Enable bloom mipmap blur */
  bloomMipmapBlur: boolean;
  vignetteIntensity: number;
  /** Vignette darkening offset at edges (0-1) */
  vignetteOffset: number;
  toneMappingExposure: number;
  toneMappingWhitePoint: number;
  /** Tone mapping mode (ACES_FILMIC, REINHARD, NEUTRAL, etc.) */
  toneMappingMode: string;
  smaaEnabled: boolean;
  smaaPreset: string;

  // Runtime state
  generation: GenerationState;
  mapData: GeneratedMapData | null;
  buildings: Building[];
  tensorField: TensorField | null;
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  /** Currently highlighted neighborhood for visual feedback */
  highlightedNeighborhoodId: string | null;

  // === Render State (computed, not persisted) ===
  /**
   * Unified render state for Theatre ON and OFF.
   * Updated by useDayNightCycle (Theatre OFF) or useTheatreRender (Theatre ON).
   */
  render: RenderState;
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
  setAmbientIntensity: (intensity: number) => void;
  setDirectionalIntensity: (intensity: number) => void;

  // --- Theatre.js Debug ---
  setShowPerfOverlay: (show: boolean) => void;
  setShowTheatreEditor: (v: boolean) => void;
  setShowBoundingBox: (v: boolean) => void;
  setShowWireframe: (v: boolean) => void;
  setEnableShadows: (v: boolean) => void;

  // --- Lighting ---
  setBaseAmbientIntensity: (v: number) => void;
  setShadowMapSize: (v: string) => void;
  setShadowBias: (v: number) => void;
  setShadowCameraSize: (v: number) => void;
  setShadowCameraFar: (v: number) => void;
  setUseRealTime: (v: boolean) => void;
  setTimeOfDay: (v: number) => void;
  setTimeSpeed: (v: number) => void;
  /** Sync Theatre controls from current timeOfDay + atmosphere params */
  syncTheatreFromTimeOfDay: () => void;
  /** Reset Theatre controls to default values (midday blue sky) */
  resetTheatreToDefaults: () => void;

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

  // --- Camera Orbit ---
  setOrbitMinDistance: (v: number) => void;
  setOrbitMaxDistance: (v: number) => void;
  setOrbitDampingFactor: (v: number) => void;
  setOrbitMaxPolarAngle: (v: number) => void;
  setOrbitMinPolarAngle: (v: number) => void;

  // --- Camera Properties ---
  setCameraFov: (v: number) => void;
  setCameraNear: (v: number) => void;
  setCameraFar: (v: number) => void;

  // --- Camera Pose ---
  setCameraPose: (
    position: [number, number, number],
    target: [number, number, number],
  ) => void;

  // --- Sky (Theatre.js overrides) ---
  setTurbidity: (v: number) => void;
  setRayleigh: (v: number) => void;
  setMieCoefficient: (v: number) => void;
  setMieDirectionalG: (v: number) => void;
  setSkyDistance: (v: number) => void;

  // --- Stars (Theatre.js overrides) ---
  setStarsRadius: (v: number) => void;
  setStarsDepth: (v: number) => void;
  setStarsCount: (v: number) => void;
  setStarsFactor: (v: number) => void;
  setStarsSaturation: (v: number) => void;
  setStarsSpeed: (v: number) => void;
  setStarsFade: (v: boolean) => void;

  // --- Fog (Theatre.js overrides) ---
  setFogDensity: (v: number) => void;
  setFogNear: (v: number) => void;
  setFogFar: (v: number) => void;
  setFogColor: (v: string) => void;

  // --- Post-processing (Theatre.js overrides) ---
  setBloomIntensity: (v: number) => void;
  setBloomThreshold: (v: number) => void;
  setBloomRadius: (v: number) => void;
  setBloomLuminanceSmoothing: (v: number) => void;
  setBloomMipmapBlur: (v: boolean) => void;
  setVignetteIntensity: (v: number) => void;
  setVignetteOffset: (v: number) => void;
  setToneMappingExposure: (v: number) => void;
  setToneMappingWhitePoint: (v: number) => void;
  setToneMappingMode: (v: string) => void;
  setSmaaEnabled: (v: boolean) => void;
  setSmaaPreset: (v: string) => void;

  // History
  clearHistory: () => void;

  // Render State
  /** Update render state (used by useDayNightCycle and useTheatreRender) */
  updateRender: (params: Partial<RenderState>) => void;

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
  baseAmbientIntensity: 0.05,
  shadowMapSize: '2048',
  shadowBias: -0.0001,
  shadowCameraSize: 200,
  shadowCameraFar: 500,
  showPerfOverlay: false,
  showTheatreEditor: false,
  showBoundingBox: true,
  showWireframe: false,
  enableShadows: false,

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

  // Camera Orbit
  orbitMinDistance: 10,
  orbitMaxDistance: 10000,
  orbitDampingFactor: 0.05,
  orbitMaxPolarAngle: 1.5608,
  orbitMinPolarAngle: 0.1,

  // Camera Properties — match MapCanvas3D.tsx defaults
  cameraFov: 45,
  cameraNear: 1,
  cameraFar: 10000,

  // Camera Pose — null until first OrbitControls movement or scene positioning
  cameraPosition: null,
  cameraTarget: null,

  // --- Sky (Theatre.js overrides) — default to midday blue sky ---
  turbidity: 1,
  rayleigh: 0.5,
  mieCoefficient: 0.005,
  mieDirectionalG: 0.8,
  skyDistance: 450000,

  // --- Stars (Theatre.js overrides) ---
  starsRadius: 2000,
  starsDepth: 500,
  starsCount: 5000,
  starsFactor: 6,
  starsSaturation: 0.5,
  starsSpeed: 0.5,
  starsFade: true,

  // --- Fog (Theatre.js overrides) ---
  fogDensity: 0.0002,
  fogNear: 50,
  fogFar: 800,
  fogColor: '#ffffff',

  // --- Post-processing (Theatre.js overrides) ---
  bloomIntensity: 0.5,
  bloomThreshold: 0.8,
  bloomRadius: 0.4,
  bloomLuminanceSmoothing: 0.9,
  bloomMipmapBlur: true,
  vignetteIntensity: 0.3,
  vignetteOffset: 0.3,
  toneMappingExposure: 1.0,
  toneMappingWhitePoint: 4.0,
  toneMappingMode: 'ACES_FILMIC',
  smaaEnabled: true,
  smaaPreset: 'MEDIUM',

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

  // Render state (computed, not persisted)
  render: DEFAULT_RENDER_STATE,
};

// ============================================================================
// Store
// ============================================================================

export const useCitiesStore = create<CitiesState & CitiesActions>()(
  persist(
    (set, get) => ({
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
      setAmbientIntensity: (ambientIntensity: number) => set({ ambientIntensity }),
      setDirectionalIntensity: (directionalIntensity: number) => set({ directionalIntensity }),
      setBaseAmbientIntensity: (baseAmbientIntensity: number) => set({ baseAmbientIntensity }),
      setShadowMapSize: (shadowMapSize: string) => set({ shadowMapSize }),
      setShadowBias: (shadowBias: number) => set({ shadowBias }),
      setShadowCameraSize: (shadowCameraSize: number) => set({ shadowCameraSize }),
      setShadowCameraFar: (shadowCameraFar: number) => set({ shadowCameraFar }),

      // Theatre.js Debug
      setShowPerfOverlay: (showPerfOverlay: boolean) => set({ showPerfOverlay }),
      setShowTheatreEditor: (showTheatreEditor: boolean) => set({ showTheatreEditor }),
      setShowBoundingBox: (showBoundingBox: boolean) => set({ showBoundingBox }),
      setShowWireframe: (showWireframe: boolean) => set({ showWireframe }),
      setEnableShadows: (enableShadows: boolean) => set({ enableShadows }),

      // Day/Night Cycle
      setUseRealTime: (useRealTime: boolean) => set({ useRealTime }),
      setTimeOfDay: (timeOfDay: number) => set({ timeOfDay }),
      setTimeSpeed: (timeSpeed: number) => set({ timeSpeed }),

      /**
       * Sync Theatre controls from the current timeOfDay.
       * Called when Theatre is enabled to ensure controls match the scene.
       */
      syncTheatreFromTimeOfDay: () => {
        const state = get();
        const { timeOfDay } = state;

        // Get sun angles from timeOfDay
        const { azimuth, elevation } = SunCalculationService.getSunAnglesFromTimeOfDay(timeOfDay);

        // Get atmosphere params from day/night cycle
        const atmosphere = DayNightCycleService.getAtmosphereParams(timeOfDay);

        set({
          // Sun position
          sunAngle: azimuth,
          sunElevation: elevation,
          // Light intensities
          ambientIntensity: atmosphere.hemisphereIntensity,
          directionalIntensity: atmosphere.sunIntensity,
          // Sky params
          turbidity: atmosphere.turbidity,
          rayleigh: atmosphere.rayleigh,
          mieCoefficient: atmosphere.mieCoefficient,
          mieDirectionalG: atmosphere.mieDirectionalG,
          // Post-processing
          bloomIntensity: atmosphere.bloomIntensity,
          bloomThreshold: atmosphere.bloomThreshold,
          bloomRadius: atmosphere.bloomRadius,
          vignetteIntensity: atmosphere.vignetteIntensity,
          toneMappingExposure: atmosphere.toneMappingExposure,
          toneMappingWhitePoint: atmosphere.toneMappingWhitePoint,
          // Fog
          fogDensity: atmosphere.fogDensity,
          fogNear: atmosphere.fogNear,
          fogFar: atmosphere.fogFar,
        });
      },

      /**
       * Reset Theatre controls to default values (midday blue sky).
       * Useful for clearing old persisted values from localStorage.
       */
      resetTheatreToDefaults: () => {
        const middayAtmosphere = DayNightCycleService.getAtmosphereParams(12);
        set({
          // Sun position (noon, sun high in the sky)
          sunAngle: 180, // South
          sunElevation: 50, // High elevation
          // Light intensities
          ambientIntensity: 0.35,
          directionalIntensity: 1.5,
          // Sky params (midday blue)
          turbidity: 1,
          rayleigh: 0.5,
          mieCoefficient: 0.005,
          mieDirectionalG: 0.8,
          // Post-processing
          bloomIntensity: middayAtmosphere.bloomIntensity,
          bloomThreshold: middayAtmosphere.bloomThreshold,
          bloomRadius: middayAtmosphere.bloomRadius,
          vignetteIntensity: middayAtmosphere.vignetteIntensity,
          toneMappingExposure: 1.0,
          toneMappingWhitePoint: 4.0,
          // Fog
          fogDensity: 0.0001,
          fogNear: 50,
          fogFar: 800,
        });
      },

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

      // Camera Properties
      setCameraFov: (cameraFov: number) => set({ cameraFov }),
      setCameraNear: (cameraNear: number) => set({ cameraNear }),
      setCameraFar: (cameraFar: number) => set({ cameraFar }),

      // Camera Orbit
      setOrbitMinDistance: (orbitMinDistance: number) => set({ orbitMinDistance }),
      setOrbitMaxDistance: (orbitMaxDistance: number) => set({ orbitMaxDistance }),
      setOrbitDampingFactor: (orbitDampingFactor: number) => set({ orbitDampingFactor }),
      setOrbitMaxPolarAngle: (orbitMaxPolarAngle: number) => set({ orbitMaxPolarAngle }),
      setOrbitMinPolarAngle: (orbitMinPolarAngle: number) => set({ orbitMinPolarAngle }),

      // Camera Pose
      setCameraPose: (
        cameraPosition: [number, number, number],
        cameraTarget: [number, number, number],
      ) => set({ cameraPosition, cameraTarget }),

      // --- Sky (Theatre.js overrides) ---
      setTurbidity: (turbidity: number) => set({ turbidity }),
      setRayleigh: (rayleigh: number) => set({ rayleigh }),
      setMieCoefficient: (mieCoefficient: number) => set({ mieCoefficient }),
      setMieDirectionalG: (mieDirectionalG: number) => set({ mieDirectionalG }),
      setSkyDistance: (skyDistance: number) => set({ skyDistance }),

      // --- Stars (Theatre.js overrides) ---
      setStarsRadius: (starsRadius: number) => set({ starsRadius }),
      setStarsDepth: (starsDepth: number) => set({ starsDepth }),
      setStarsCount: (starsCount: number) => set({ starsCount }),
      setStarsFactor: (starsFactor: number) => set({ starsFactor }),
      setStarsSaturation: (starsSaturation: number) => set({ starsSaturation }),
      setStarsSpeed: (starsSpeed: number) => set({ starsSpeed }),
      setStarsFade: (starsFade: boolean) => set({ starsFade }),

      // --- Fog (Theatre.js overrides) ---
      setFogDensity: (fogDensity: number) => set({ fogDensity }),
      setFogNear: (fogNear: number) => set({ fogNear }),
      setFogFar: (fogFar: number) => set({ fogFar }),
      setFogColor: (fogColor: string) => set({ fogColor }),

      // --- Post-processing (Theatre.js overrides) ---
      setBloomIntensity: (bloomIntensity: number) => set({ bloomIntensity }),
      setBloomThreshold: (bloomThreshold: number) => set({ bloomThreshold }),
      setBloomRadius: (bloomRadius: number) => set({ bloomRadius }),
      setBloomLuminanceSmoothing: (bloomLuminanceSmoothing: number) => set({ bloomLuminanceSmoothing }),
      setBloomMipmapBlur: (bloomMipmapBlur: boolean) => set({ bloomMipmapBlur }),
      setVignetteIntensity: (vignetteIntensity: number) => set({ vignetteIntensity }),
      setVignetteOffset: (vignetteOffset: number) => set({ vignetteOffset }),
      setToneMappingExposure: (toneMappingExposure: number) => set({ toneMappingExposure }),
      setToneMappingWhitePoint: (toneMappingWhitePoint: number) => set({ toneMappingWhitePoint }),
      setToneMappingMode: (toneMappingMode: string) => set({ toneMappingMode }),
      setSmaaEnabled: (smaaEnabled: boolean) => set({ smaaEnabled }),
      setSmaaPreset: (smaaPreset: string) => set({ smaaPreset }),

      // History
      clearHistory: () => set({ generationHistory: [] }),

      // Render State
      updateRender: (params: Partial<RenderState>) =>
        set(state => ({ render: { ...state.render, ...params } })),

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
        baseAmbientIntensity: state.baseAmbientIntensity,
        shadowMapSize: state.shadowMapSize,
        shadowBias: state.shadowBias,
        shadowCameraSize: state.shadowCameraSize,
        shadowCameraFar: state.shadowCameraFar,
        showPerfOverlay: state.showPerfOverlay,
        showBoundingBox: state.showBoundingBox,
        showWireframe: state.showWireframe,
        enableShadows: state.enableShadows,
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
        // Camera Orbit
        orbitMinDistance: state.orbitMinDistance,
        orbitMaxDistance: state.orbitMaxDistance,
        orbitDampingFactor: state.orbitDampingFactor,
        orbitMaxPolarAngle: state.orbitMaxPolarAngle,
        orbitMinPolarAngle: state.orbitMinPolarAngle,
        // Camera Properties
        cameraFov: state.cameraFov,
        cameraNear: state.cameraNear,
        cameraFar: state.cameraFar,
        // Camera Pose — survives Theatre toggle and reload
        cameraPosition: state.cameraPosition,
        cameraTarget: state.cameraTarget,
        // Day/Night Cycle
        useRealTime: state.useRealTime,
        timeOfDay: state.timeOfDay,
        timeSpeed: state.timeSpeed,
        // Sky
        turbidity: state.turbidity,
        rayleigh: state.rayleigh,
        mieCoefficient: state.mieCoefficient,
        mieDirectionalG: state.mieDirectionalG,
        skyDistance: state.skyDistance,
        // Stars
        starsRadius: state.starsRadius,
        starsDepth: state.starsDepth,
        starsCount: state.starsCount,
        starsFactor: state.starsFactor,
        starsSaturation: state.starsSaturation,
        starsSpeed: state.starsSpeed,
        starsFade: state.starsFade,
        // Fog
        fogDensity: state.fogDensity,
        fogNear: state.fogNear,
        fogFar: state.fogFar,
        fogColor: state.fogColor,
        // Post-processing
        bloomIntensity: state.bloomIntensity,
        bloomThreshold: state.bloomThreshold,
        bloomRadius: state.bloomRadius,
        bloomLuminanceSmoothing: state.bloomLuminanceSmoothing,
        bloomMipmapBlur: state.bloomMipmapBlur,
        vignetteIntensity: state.vignetteIntensity,
        vignetteOffset: state.vignetteOffset,
        toneMappingExposure: state.toneMappingExposure,
        toneMappingWhitePoint: state.toneMappingWhitePoint,
        toneMappingMode: state.toneMappingMode,
        smaaEnabled: state.smaaEnabled,
        smaaPreset: state.smaaPreset,
      }),
    },
  ),
);
