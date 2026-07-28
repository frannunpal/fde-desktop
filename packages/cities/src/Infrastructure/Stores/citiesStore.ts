/**
 * Cities Store - Zustand store with persistence
 *
 * Uses persist middleware to save UI state to localStorage.
 * Generation state is not persisted (runtime only).
 *
 * NOTE: This store intentionally spans multiple domains (generation, selection,
 * UI, scene, day/night cycle). Actions frequently modify several domains
 * atomically; splitting would require cross-store subscriptions and add
 * complexity. Keep as-is unless a clear domain boundary emerges.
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
import { DEFAULT_ROAD_WIDTHS } from '../../Shared/Constants/roadWidths';
import { DEFAULT_GENERATION_SIZE } from '../../Shared/Constants/generationSizes';
import type { SceneNode } from '../../Presentation/SceneGraph/types';
import type { SceneGraphNode } from '../../Presentation/SceneGraph/sceneGraphTypes';
import * as THREE from 'three';
import { getDefaultValues } from '../../Presentation/SceneGraph/sceneElementSchemas';
import type { ViewState } from '../../Shared/Types';
import type { ViewMode } from '../../Shared/Constants';
import { isDev } from '@fde-desktop/fde-core';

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
  viewMode: ViewMode;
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

  /** Generation image size (width/height) */
  generationWidth: number;
  generationHeight: number;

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
  /** Ambient light color (hex) — sky/shadow tint driven by day-night cycle */
  ambientColor: string;
  /** Ambient light intensity (0-3) — defaults must match theatreSchema.getDefaultValues() */
  ambientIntensity: number;
  /** Directional (sun) light intensity (0-3) — defaults must match theatreSchema.getDefaultValues() */
  directionalIntensity: number;
  /** Base ambient light intensity for <ambientLight> (0-1) */
  baseAmbientIntensity: number;
  /** Whether the ambient light is visible (toggle in Scene Tree) */
  ambientLightEnabled: boolean;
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
  flyToTarget: ViewState | null;
  /** When set, the Three.js camera flies to this world-space position */
  threeFlyToTarget: { x: number; y: number; z: number } | null;

  // --- Fog (Theatre.js overrides) ---
  fogEnabled: boolean;
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  /** Fog color stored as hex string */
  fogColor: string;

  // --- Sky ---
  skyTurbidity: number;
  skyRayleigh: number;
  skyMieCoefficient: number;
  skyMieDirectionalG: number;

  // --- Post-processing (Theatre.js overrides) ---
  vignetteIntensity: number;
  /** Vignette darkening offset at edges (0-1) */
  vignetteOffset: number;
  /** Whether the vignette overlay is enabled */
  vignetteEnabled: boolean;
  /** Three.js tone mapping algorithm: 0=None,1=Linear,2=Reinhard,3=Cineon,4=ACESFilmic,6=AgX,7=Neutral */
  toneMappingType: number;
  toneMappingExposure: number;
  /** Tone-mapping contrast (0-3, 1=default) for three.js renderer */
  toneMappingContrast: number;
  /** Tone-mapping saturation (0-3, 1=default) for three.js renderer */
  toneMappingSaturation: number;
  // --- Shadow map ---
  /** THREE.ShadowMapType value: 0=Basic,1=PCF,2=PCFSoft,3=VSM */
  shadowMapType: number;
  shadowNormalBias: number;
  // --- SSAO ---
  ssaoSamples: number;
  ssaoRings: number;
  ssaoRadius: number;
  ssaoIntensity: number;
  ssaoBias: number;
  ssaoLuminanceInfluence: number;
  ssaoColor: string;
  // --- Bloom ---
  bloomLuminanceThreshold: number;
  bloomLuminanceSmoothing: number;
  bloomIntensityOverride: number;
  bloomRadius: number;
  bloomLevels: number;
  bloomMipmapBlur: boolean;

  // --- Hemisphere Light (base scene light) ---
  /** Multiplier applied to the ambient light intensity from the lights prop */
  ambientBoostFactor: number;
  /** Sky color for the base hemisphere light */
  hemiLightSkyColor: string;
  /** Ground color for the base hemisphere light */
  hemiLightGroundColor: string;
  /** Intensity for the base hemisphere light */
  hemiLightIntensity: number;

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

  // Building material (Theatre-controlled)
  buildingTint: string;
  buildingShininess: number;
  buildingWireframe: boolean;

  // Mesh colours (Theatre-controlled)
  roadColor: string;
  riverColor: string;
  seaColor: string;
  parkColor: string;

  // Window uniforms (Theatre-controlled, for procedural window shader)
  windowEmissiveIntensity: number;
  windowLitFraction: number;
  windowReflectionIntensity: number;
  windowGridScale: number;
  windowEmissiveColor: string;
  floorHeight: number;

  // Building normal/relief (Theatre-controlled)
  normalStrength: number;
  cementRelief: number;
  aoCavityStrength: number;

  // Scanner (Theatre-controlled)
  scannerEnabled: boolean;
  scanColor: string;
  scanSpeed: number;
  dotColor: string;
  dotDensity: number;
  dotOpacity: number;

  // Runtime state
  generation: GenerationState;
  mapData: GeneratedMapData | null;
  buildings: Building[];
  tensorField: TensorField | null;
  /** Currently highlighted neighborhood for visual feedback */
  highlightedNeighborhoodId: string | null;

  /** Scene graph nodes (schema-driven element tree) */
  sceneNodes: SceneNode[];

  // ── Scene Graph Inspector (Needle-style) ──────────────────────────────
  /** Serialized scene graph tree from the R3F Canvas (null until first snapshot) */
  sceneGraphTree: SceneGraphNode | null;
  /** Map of uuid → THREE.Object3D for live property mutation */
  sceneObjectMap: Record<string, THREE.Object3D>;
  /** Currently selected object uuid in the SceneGraphTree outliner */
  selectedObjectUuid: string | null;

  // --- Property Group Selection (Theatre) ---
  selectedPropertyGroup: string | null;
}

/**
 * Store actions
 */
export interface CitiesActions {
  // Persisted state setters
  /** Set seed manually (marks seedDerivedFromParams = false) */
  setSeed: (seed: string) => void;
  setViewMode: (viewMode: ViewMode) => void;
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

  /** Set generation image size (width/height) */
  setGenerationSize: (width: number, height: number) => void;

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

  highlightNeighborhood: (id: string | null) => void;

  // Geographic coordinates
  setGeoCoordinates: (coords: { lat: number; lon: number }) => void;
  resetGeoCoordinates: () => void;

  // Sun position
  setSunAngle: (angle: number) => void;
  setSunElevation: (elevation: number) => void;
  setSunColor: (color: string) => void;
  setAmbientColor: (color: string) => void;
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
  setFlyToTarget: (target: ViewState | null) => void;
  /** Set threeFlyToTarget to fly the Three.js OrbitControls camera to a world-space position */
  threeFlyToTarget: { x: number; y: number; z: number } | null;
  setThreeFlyToTarget: (target: { x: number; y: number; z: number } | null) => void;

  // Z Layers

  // Road Widths

  // Road Widths
  setRoadWidthMain: (v: number) => void;

  // Per-material PBR

  // --- Fog (Theatre.js overrides) ---
  setFogEnabled: (v: boolean) => void;
  setFogDensity: (v: number) => void;
  setFogNear: (v: number) => void;
  setFogFar: (v: number) => void;
  setFogColor: (v: string) => void;

  // --- Sky ---
  setSkyTurbidity: (v: number) => void;
  setSkyRayleigh: (v: number) => void;
  setSkyMieCoefficient: (v: number) => void;
  setSkyMieDirectionalG: (v: number) => void;
  setMapStyle: (v: CitiesState['mapStyle']) => void;
  setVignetteIntensity: (v: number) => void;
  setVignetteOffset: (v: number) => void;
  setToneMappingType: (v: number) => void;
  setToneMappingExposure: (v: number) => void;
  setToneMappingContrast: (v: number) => void;
  setToneMappingSaturation: (v: number) => void;
  setShadowMapType: (v: number) => void;
  setShadowNormalBias: (v: number) => void;
  setSsaoSamples: (v: number) => void;
  setSsaoRings: (v: number) => void;
  setSsaoRadius: (v: number) => void;
  setSsaoIntensity: (v: number) => void;
  setSsaoBias: (v: number) => void;
  setSsaoLuminanceInfluence: (v: number) => void;
  setSsaoColor: (v: string) => void;
  setBloomLuminanceThreshold: (v: number) => void;
  setBloomLuminanceSmoothing: (v: number) => void;
  setBloomIntensityOverride: (v: number) => void;
  setBloomRadius: (v: number) => void;
  setBloomLevels: (v: number) => void;
  setBloomMipmapBlur: (v: boolean) => void;

  // --- Hemisphere Light ---
  setAmbientBoostFactor: (v: number) => void;
  setHemiLightSkyColor: (v: string) => void;
  setHemiLightGroundColor: (v: string) => void;
  setHemiLightIntensity: (v: number) => void;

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

  // --- Building Material (Theatre-controlled) ---
  setBuildingTint: (v: string) => void;
  setBuildingShininess: (v: number) => void;
  setBuildingWireframe: (v: boolean) => void;

  // --- Scanner (Theatre-controlled) ---
  setScannerEnabled: (v: boolean) => void;
  setScanColor: (v: string) => void;
  setScanSpeed: (v: number) => void;
  setDotColor: (v: string) => void;
  setDotDensity: (v: number) => void;
  setDotOpacity: (v: number) => void;

  // History
  // Reset
  reset: () => void;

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

  // ── Scene Graph Inspector (Needle-style) ──────────────────────────────
  /** Set the scene graph tree and object map from a SceneGraphSnapshot */
  setSceneGraphTree: (tree: SceneGraphNode, map: Record<string, THREE.Object3D>) => void;
  /** Select an object in the scene graph by uuid (null = deselect) */
  setSelectedObjectUuid: (uuid: string | null) => void;
  /** Select a property group (Buildings, Roads, etc.) in the outliner */
  setSelectedPropertyGroup: (groupName: string | null) => void;
  /** Reset a node's values to its schema defaults */
  resetNodeValues: (id: string) => void;
  /** Replace all scene nodes (for snapshot restore) */
  setSceneNodes: (nodes: SceneNode[]) => void;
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
  viewMode: isDev() ? '2d' : '3d-sun',
  colorSchemeId: 'default',
  useRandomSeed: false,
  seedDerivedFromParams: false,
  generationWidth: DEFAULT_GENERATION_SIZE.width,
  generationHeight: DEFAULT_GENERATION_SIZE.height,
  generationHistory: [],
  geoCoordinates: null,
  geoCoordinatesOverride: false,
  sunAngle: 135, // Southeast (135°), mid-morning lighting
  sunElevation: 35, // ~35° elevation = 9:30am, balanced shadows
  sunColor: '#fcf7e7', // warm white mid-morning (synced with elevation)
  ambientColor: '#99bbdd', // sky blue mid-morning — driven by day/night cycle
  ambientIntensity: 0.2, // Baja para no aplanar (research: 0.05-0.2)
  directionalIntensity: 1.5, // Más contraste = más drama (research: 0.5-2.0)
  baseAmbientIntensity: 0.05,
  ambientLightEnabled: true,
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
  threeFlyToTarget: null,

  // Z Layers

  // Per-material PBR

  // Camera Orbit

  // Camera Properties — match MapCanvas3D.tsx defaults

  // Camera Pose — null until first OrbitControls movement or scene positioning

  // --- Fog (Theatre.js overrides) ---
  fogEnabled: true,
  fogDensity: 0.0002,
  fogNear: 50,
  fogFar: 800,
  fogColor: '#f0ece0', // Warm tint for mid-morning (research: sync con hora del día)

  // --- Sky ---
  skyTurbidity: 2,
  skyRayleigh: 1,
  skyMieCoefficient: 0.005,
  skyMieDirectionalG: 0.8,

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
  vignetteIntensity: 0.0425,
  vignetteOffset: 0.3,
  vignetteEnabled: true,
  toneMappingType: 4, // 4 = THREE.ACESFilmicToneMapping
  toneMappingExposure: 1.2,
  toneMappingContrast: 1.0,
  toneMappingSaturation: 1.0,
  shadowMapType: 2, // 2 = THREE.PCFSoftShadowMap
  shadowNormalBias: 0,
  ssaoSamples: 16,
  ssaoRings: 4,
  ssaoRadius: 1.5,
  ssaoIntensity: 25,
  ssaoBias: 0.025,
  ssaoLuminanceInfluence: 0.6,
  ssaoColor: '',
  bloomLuminanceThreshold: 0.6,
  bloomLuminanceSmoothing: 0.9,
  bloomIntensityOverride: 0.5,
  bloomRadius: 0.4,
  bloomLevels: 8,
  bloomMipmapBlur: true,

  // Hemisphere Light
  ambientBoostFactor: 1.8,
  hemiLightSkyColor: '#87ceeb',
  hemiLightGroundColor: '#3a3a2e',
  hemiLightIntensity: 0.4,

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

  // Building material (Theatre-controlled)
  buildingTint: '#ffffff',
  buildingShininess: 0,
  buildingWireframe: false,

  // Mesh colours (Theatre-controlled)
  roadColor: '#aaaaaa',
  riverColor: '#1e78c8',
  seaColor: '#1a6ea0',
  parkColor: '#50a050',

  // Window uniforms (Theatre-controlled, for procedural window shader)
  windowEmissiveIntensity: 0,
  windowLitFraction: 0.5,
  windowReflectionIntensity: 0,
  windowGridScale: 0.5,
  windowEmissiveColor: '#ffcc88',
  floorHeight: 3.5,

  // Building normal/relief (Theatre-controlled)
  normalStrength: 0.2,
  cementRelief: 0.15,
  aoCavityStrength: 0.2,

  // Scanner (Theatre-controlled)
  scannerEnabled: false,
  scanColor: '#00ccff',
  scanSpeed: 0.7,
  dotColor: '#436e84',
  dotDensity: 12,
  dotOpacity: 0.4,

  // Runtime
  generation: DEFAULT_GENERATION,
  mapData: null,
  buildings: [],
  tensorField: null,
  highlightedNeighborhoodId: null,
  sceneNodes: [],
  // Scene Graph Inspector (Needle-style)
  sceneGraphTree: null,
  sceneObjectMap: {},
  selectedObjectUuid: null,

  // Property Group Selection
  selectedPropertyGroup: null,
};

// ── Per-section defaults (exported for inspector reset buttons) ───────────────

export const DEFAULT_FOG = {
  fogEnabled: DEFAULT_STATE.fogEnabled,
  fogDensity: DEFAULT_STATE.fogDensity,
  fogNear: DEFAULT_STATE.fogNear,
  fogFar: DEFAULT_STATE.fogFar,
  fogColor: DEFAULT_STATE.fogColor,
} as const;

export const DEFAULT_SKY = {
  skyTurbidity: DEFAULT_STATE.skyTurbidity,
  skyRayleigh: DEFAULT_STATE.skyRayleigh,
  skyMieCoefficient: DEFAULT_STATE.skyMieCoefficient,
  skyMieDirectionalG: DEFAULT_STATE.skyMieDirectionalG,
} as const;

export const DEFAULT_TONE_MAPPING = {
  toneMappingType: DEFAULT_STATE.toneMappingType,
  toneMappingExposure: DEFAULT_STATE.toneMappingExposure,
  toneMappingContrast: DEFAULT_STATE.toneMappingContrast,
  toneMappingSaturation: DEFAULT_STATE.toneMappingSaturation,
} as const;

export const DEFAULT_SHADOW_RENDERER = {
  shadowMapType: DEFAULT_STATE.shadowMapType,
  shadowNormalBias: DEFAULT_STATE.shadowNormalBias,
} as const;

export const DEFAULT_SSAO = {
  ssaoSamples: DEFAULT_STATE.ssaoSamples,
  ssaoRings: DEFAULT_STATE.ssaoRings,
  ssaoRadius: DEFAULT_STATE.ssaoRadius,
  ssaoIntensity: DEFAULT_STATE.ssaoIntensity,
  ssaoBias: DEFAULT_STATE.ssaoBias,
  ssaoLuminanceInfluence: DEFAULT_STATE.ssaoLuminanceInfluence,
  ssaoColor: DEFAULT_STATE.ssaoColor,
} as const;

export const DEFAULT_BLOOM = {
  bloomLuminanceThreshold: DEFAULT_STATE.bloomLuminanceThreshold,
  bloomLuminanceSmoothing: DEFAULT_STATE.bloomLuminanceSmoothing,
  bloomIntensityOverride: DEFAULT_STATE.bloomIntensityOverride,
  bloomRadius: DEFAULT_STATE.bloomRadius,
  bloomLevels: DEFAULT_STATE.bloomLevels,
  bloomMipmapBlur: DEFAULT_STATE.bloomMipmapBlur,
} as const;

export const DEFAULT_HEMI_LIGHT = {
  hemiLightSkyColor: DEFAULT_STATE.hemiLightSkyColor,
  hemiLightGroundColor: DEFAULT_STATE.hemiLightGroundColor,
  hemiLightIntensity: DEFAULT_STATE.hemiLightIntensity,
} as const;

export const DEFAULT_AMBIENT_BOOST = DEFAULT_STATE.ambientBoostFactor;

// ============================================================================
// Store
// ============================================================================

/**
 * Derive seed from all generation params.
 */
function deriveSeedFromParams(configs: {
  roadsConfig: RoadsConfig;
  coastlineConfig: CoastlineConfig;
  riverConfig: RiverConfig;
  parksConfig: ParksConfig;
  buildingsConfig: BuildingsConfig;
}): { seed: string; seedDerivedFromParams: true } {
  return {
    seed: paramsToSeed(
      configs.roadsConfig,
      configs.coastlineConfig,
      configs.riverConfig,
      configs.parksConfig,
      configs.buildingsConfig,
    ),
    seedDerivedFromParams: true,
  };
}

/**
 * Add an entry to generation history (max 20 entries, FIFO, deduplicated by seed).
 */
function addGenerationHistory(
  history: GenerationHistoryEntry[],
  seed: string,
  derivedFromParams: boolean,
): GenerationHistoryEntry[] {
  const newEntry: GenerationHistoryEntry = { seed, timestamp: Date.now(), derivedFromParams };
  const filtered = history.filter(h => h.seed !== seed);
  return [newEntry, ...filtered].slice(0, 20);
}

/** Keys for simple number setters generated via factory */
const NUMERIC_SETTER_KEYS = [
  'sunAngle',
  'sunElevation',
  'ambientIntensity',
  'directionalIntensity',
  'baseAmbientIntensity',
  'timeOfDay',
  'timeSpeed',
  'camLat',
  'camLon',
  'camZoom',
  'camPitch',
  'camBearing',
  'fogDensity',
  'fogNear',
  'fogFar',
  'skyTurbidity',
  'skyRayleigh',
  'skyMieCoefficient',
  'skyMieDirectionalG',
  'toneMappingType',
  'shadowMapType',
  'shadowNormalBias',
  'ssaoRings',
  'ssaoBias',
  'bloomLevels',
  'vignetteIntensity',
  'vignetteOffset',
  'toneMappingExposure',
  'toneMappingContrast',
  'toneMappingSaturation',
  'ssaoSamples',
  'ssaoRadius',
  'ssaoIntensity',
  'ssaoLuminanceInfluence',
  'bloomLuminanceThreshold',
  'bloomLuminanceSmoothing',
  'bloomIntensityOverride',
  'bloomRadius',
  'terrainExaggeration',
  'roadWidthMain',
  'roadWidthMajor',
  'roadWidthMinor',
  'riverOpacity',
  'parksOpacity',
  'roadsOpacity',
  'seaOpacity',
  'buildingsOpacity',
  'buildingShininess',
  'windowEmissiveIntensity',
  'windowLitFraction',
  'windowReflectionIntensity',
  'windowGridScale',
  'floorHeight',
  'normalStrength',
  'cementRelief',
  'aoCavityStrength',
  'scanSpeed',
  'dotDensity',
  'dotOpacity',
  'ambientBoostFactor',
  'hemiLightIntensity',
] as const;

/** Keys for simple boolean setters generated via factory */
const BOOLEAN_SETTER_KEYS = [
  'useRealTime',
  'fogEnabled',
  'bloomMipmapBlur',
  'terrainEnabled',
  'buildingsEnabled',
  'roadsEnabled',
  'parksEnabled',
  'riverEnabled',
  'seaEnabled',
  'buildingWireframe',
  'scannerEnabled',
  'ambientLightEnabled',
  'vignetteEnabled',
] as const;

/** Keys for simple string setters generated via factory */
const STRING_SETTER_KEYS = [
  'sunColor',
  'ambientColor',
  'fogColor',
  'wireframeColor',
  'ssaoColor',
  'hemiLightSkyColor',
  'hemiLightGroundColor',
  'buildingTint',
  'roadColor',
  'riverColor',
  'seaColor',
  'parkColor',
  'windowEmissiveColor',
  'scanColor',
  'dotColor',
] as const;

export const useCitiesStore = create<CitiesState & CitiesActions>()(
  persist(
    set =>
      ({
        ...DEFAULT_STATE,

        // Persisted state setters
        setSeed: (seed: string) => set({ seed, seedDerivedFromParams: false }),
        setViewMode: (viewMode: ViewMode) => set({ viewMode }),
        setColorSchemeId: (colorSchemeId: string) => set({ colorSchemeId }),
        setUseRandomSeed: (useRandomSeed: boolean) => set({ useRandomSeed }),

        // Generation params — each setter derives a new seed from the full params snapshot
        setRoadsConfig: (roadsConfig: RoadsConfig) =>
          set(state => ({
            roadsConfig,
            ...deriveSeedFromParams({ ...state, roadsConfig }),
          })),

        setCoastlineConfig: (coastlineConfig: CoastlineConfig) =>
          set(state => ({
            coastlineConfig,
            ...deriveSeedFromParams({ ...state, coastlineConfig }),
          })),

        setRiverConfig: (riverConfig: RiverConfig) =>
          set(state => ({
            riverConfig,
            ...deriveSeedFromParams({ ...state, riverConfig }),
          })),

        setParksConfig: (parksConfig: ParksConfig) =>
          set(state => ({
            parksConfig,
            ...deriveSeedFromParams({ ...state, parksConfig }),
          })),

        setBuildingsConfig: (buildingsConfig: BuildingsConfig) =>
          set(state => ({
            buildingsConfig,
            ...deriveSeedFromParams({ ...state, buildingsConfig }),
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

        setGenerationSize: (width, height) =>
          set({ generationWidth: width, generationHeight: height }),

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
            const updatedHistory = addGenerationHistory(
              state.generationHistory,
              state.seed,
              state.seedDerivedFromParams,
            );
            const geoCoordinates = state.geoCoordinatesOverride
              ? state.geoCoordinates
              : seedToCoordinates(state.seed);

            return {
              generation: { status: 'done', phase: 'complete', progress: 1, error: null },
              mapData,
              buildings,
              tensorField,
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
          }),

        loadFromCache: (entry: CityCacheEntry) =>
          set(state => {
            const updatedHistory = addGenerationHistory(state.generationHistory, entry.seed, false);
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
              highlightedNeighborhoodId: null,
              generationHistory: updatedHistory,
              geoCoordinates,
              // Sync camera position to city coordinates so SunCalc lighting uses the new location
              camLat: geoCoordinates?.lat ?? state.camLat,
              camLon: geoCoordinates?.lon ?? state.camLon,
            };
          }),

        // Neighborhood highlight
        highlightNeighborhood: (highlightedNeighborhoodId: string | null) =>
          set({ highlightedNeighborhoodId }),

        // Geographic coordinates
        setGeoCoordinates: (geoCoordinates: { lat: number; lon: number }) =>
          set({ geoCoordinates, geoCoordinatesOverride: true }),

        resetGeoCoordinates: () => set({ geoCoordinates: null, geoCoordinatesOverride: false }),

        setMapStyle: (mapStyle: CitiesState['mapStyle']) => set({ mapStyle }),

        // Special setters (non-factory)
        setSimulationDate: (simulationDate: string | null) => set({ simulationDate }),
        setFlyToTarget: (target: ViewState | null) => set({ flyToTarget: target }),
        setThreeFlyToTarget: (target: { x: number; y: number; z: number } | null) =>
          set({ threeFlyToTarget: target }),

        // Factory-generated simple setters
        ...Object.fromEntries(
          NUMERIC_SETTER_KEYS.map(key => [
            `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
            (v: number) => set({ [key]: v }),
          ]),
        ),
        ...Object.fromEntries(
          BOOLEAN_SETTER_KEYS.map(key => [
            `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
            (v: boolean) => set({ [key]: v }),
          ]),
        ),
        ...Object.fromEntries(
          STRING_SETTER_KEYS.map(key => [
            `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
            (v: string) => set({ [key]: v }),
          ]),
        ),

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
            sceneNodes: state.sceneNodes.map(n =>
              n.id === id ? { ...n, enabled: !n.enabled } : n,
            ),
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

            interface SceneNodeDef {
              readonly id: string;
              readonly schemaType: string;
              readonly label: string;
              readonly locked?: true;
            }

            const SCENE_NODE_DEFS: SceneNodeDef[] = [
              { id: 'env-terrain', schemaType: 'terrain', label: 'Terrain' },
              { id: 'env-fog', schemaType: 'fog', label: 'Fog' },
              {
                id: 'mesh-buildings',
                schemaType: 'building-mesh',
                label: 'Buildings',
                locked: true,
              },
              { id: 'mesh-roads', schemaType: 'road-mesh', label: 'Roads', locked: true },
              { id: 'mesh-parks', schemaType: 'park-mesh', label: 'Parks', locked: true },
              { id: 'mesh-river', schemaType: 'river-mesh', label: 'River', locked: true },
              { id: 'mesh-sea', schemaType: 'sea-mesh', label: 'Sea', locked: true },
              {
                id: 'light-ambient',
                schemaType: 'ambient-light',
                label: 'Ambient Light',
                locked: true,
              },
              { id: 'light-sun', schemaType: 'directional-light', label: 'Sun', locked: true },
              { id: 'effect-vignette', schemaType: 'vignette', label: 'Vignette' },
              { id: 'effect-tone-mapping', schemaType: 'tone-mapping', label: 'Tone Mapping' },
              { id: 'light-shadow', schemaType: 'shadow-settings', label: 'Shadows', locked: true },
              { id: 'cam-main', schemaType: 'camera', label: 'Camera' },
              { id: 'time-main', schemaType: 'time-controls', label: 'Time Controls' },
              { id: 'style-main', schemaType: 'map-style', label: 'Map Style' },
            ] as const;

            const defaults: SceneNode[] = SCENE_NODE_DEFS.map(def => ({
              id: def.id,
              schemaType: def.schemaType,
              label: def.label,
              enabled: true,
              visible: true,
              ...(def.locked ? { locked: true } : {}),
              values: getDefaultValues(def.schemaType),
            }));

            return { sceneNodes: defaults };
          }),

        resetNodeValues: (id: string) =>
          set(state => ({
            sceneNodes: state.sceneNodes.map(n =>
              n.id === id ? { ...n, values: { ...getDefaultValues(n.schemaType) } } : n,
            ),
          })),

        setSceneNodes: (nodes: SceneNode[]) => set({ sceneNodes: nodes }),

        // ── Scene Graph Inspector (Needle-style) ───────────────────────
        setSceneGraphTree: (tree, map) => set({ sceneGraphTree: tree, sceneObjectMap: map }),

        setSelectedObjectUuid: uuid => set({ selectedObjectUuid: uuid }),

        setSelectedPropertyGroup: (groupName: string | null) =>
          set({ selectedPropertyGroup: groupName, selectedObjectUuid: null }),
      }) as CitiesState & CitiesActions,
    {
      name: 'cities-store',
      version: 9,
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
            vignetteIntensity: 0.0425,
            toneMappingExposure: 1.2,
          } as unknown as CitiesState & CitiesActions;
        }
        if (version < 6) {
          // v6: reduce windowGridScale from 40 to 0.8 for sane window density
          return {
            ...(persistedState as Record<string, unknown>),
            windowGridScale: 0.8,
          } as unknown as CitiesState & CitiesActions;
        }
        if (version < 7) {
          // v7: increase windowGridScale for denser Shadertoy-like window pattern
          return {
            ...(persistedState as Record<string, unknown>),
            windowGridScale: 2.0,
          } as unknown as CitiesState & CitiesActions;
        }
        if (version < 8) {
          // v8: fix window shader — correct scale (metres), reduce reflection, add floorHeight
          return {
            ...(persistedState as Record<string, unknown>),
            windowGridScale: 0.5,
            windowReflectionIntensity: 0,
            floorHeight: 3.5,
          } as unknown as CitiesState & CitiesActions;
        }
        if (version < 9) {
          // v9: expose scanner params in Theatre + increase reflection default
          return {
            ...(persistedState as Record<string, unknown>),
            windowReflectionIntensity: 0,
            scannerEnabled: false,
            scanColor: '#00ccff',
            scanSpeed: 0.7,
            dotColor: '#436e84',
            dotDensity: 12,
            dotOpacity: 0.4,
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
      // ⚠️ Exclude all ANIMATED_FIELDS (driven by useDayNightCycle rAF at ~60Hz)
      // and sceneNodes (also rewritten each rAF tick by FIELD_TO_NODE sync) —
      // otherwise every transition triggers ~50–60 localStorage writes serializing
      // the entire store.
      partialize: ({
        generation: _g,
        mapData: _md,
        buildings: _b,
        tensorField: _tf,
        highlightedNeighborhoodId: _hni,
        sceneGraphTree: _sgt,
        sceneObjectMap: _som,
        selectedObjectUuid: _sou,
        // Animated fields (useDayNightCycle.ts:ANIMATED_FIELDS)
        sunAngle: _sa,
        sunElevation: _se,
        sunColor: _sc,
        fogDensity: _fd,
        fogNear: _fn,
        fogFar: _ff,
        fogColor: _fc,
        vignetteIntensity: _vi,
        toneMappingExposure: _tme,
        ambientIntensity: _ai,
        directionalIntensity: _di,
        windowEmissiveIntensity: _wei,
        windowLitFraction: _wlf,
        windowEmissiveColor: _wec,
        bloomIntensityOverride: _bio,
        bloomRadius: _br,
        bloomLuminanceThreshold: _blt,
        ambientColor: _ac,
        hemiLightSkyColor: _hlsc,
        hemiLightGroundColor: _hlgc,
        hemiLightIntensity: _hli,
        skyTurbidity: _st,
        skyRayleigh: _sr,
        // sceneNodes mutates each rAF tick via FIELD_TO_NODE
        sceneNodes: _sn,
        ...persisted
      }) => persisted,
    },
  ),
);
