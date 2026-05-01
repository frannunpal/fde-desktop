import { types } from '@theatre/core';
import {
  DEFAULT_Z_LEVELS,
  DEFAULT_ROAD_WIDTHS,
  DEFAULT_MATERIAL_PROPS,
  ENVIRONMENT_PRESETS,
  DEFAULT_ENVIRONMENT_PRESET_INDEX,
} from '../../../Shared/Constants';

export interface TheatrePropertyConfig {
  min: number;
  max: number;
  defaultValue: number;
  storeSetter: string;
}

// ---------------------------------------------------------------------------
// Groups — each becomes a separate Theatre object in the panel
// ---------------------------------------------------------------------------

export const THEATRE_GROUPS = {
  Lighting: {
    sunAngle: { min: 0, max: 360, defaultValue: 225, storeSetter: 'setSunAngle' },
    sunElevation: { min: 0, max: 90, defaultValue: 45, storeSetter: 'setSunElevation' },
    ambientIntensity: { min: 0, max: 3, defaultValue: 0.6, storeSetter: 'setAmbientIntensity' },
    directionalIntensity: {
      min: 0,
      max: 3,
      defaultValue: 0.8,
      storeSetter: 'setDirectionalIntensity',
    },
  },
  Sky: {
    skyTurbidity: { min: 0, max: 20, defaultValue: 8, storeSetter: 'setSkyTurbidity' },
    skyRayleigh: { min: 0, max: 4, defaultValue: 0.5, storeSetter: 'setSkyRayleigh' },
    skyMieCoefficient: {
      min: 0,
      max: 0.1,
      defaultValue: 0.005,
      storeSetter: 'setSkyMieCoefficient',
    },
    skyMieDirectionalG: {
      min: 0,
      max: 1,
      defaultValue: 0.8,
      storeSetter: 'setSkyMieDirectionalG',
    },
  },
  'Z Layers': {
    zGround: { min: -5, max: 10, defaultValue: DEFAULT_Z_LEVELS.ground, storeSetter: 'setZGround' },
    zParks: { min: -5, max: 10, defaultValue: DEFAULT_Z_LEVELS.parks, storeSetter: 'setZParks' },
    zSea: { min: -5, max: 10, defaultValue: DEFAULT_Z_LEVELS.sea, storeSetter: 'setZSea' },
    zRiver: { min: -5, max: 10, defaultValue: DEFAULT_Z_LEVELS.river, storeSetter: 'setZRiver' },
    zMinorRoads: {
      min: -5,
      max: 10,
      defaultValue: DEFAULT_Z_LEVELS.minorRoads,
      storeSetter: 'setZMinorRoads',
    },
    zMajorRoads: {
      min: -5,
      max: 10,
      defaultValue: DEFAULT_Z_LEVELS.majorRoads,
      storeSetter: 'setZMajorRoads',
    },
    zMainRoads: {
      min: -5,
      max: 10,
      defaultValue: DEFAULT_Z_LEVELS.mainRoads,
      storeSetter: 'setZMainRoads',
    },
    zBuildingsOffset: {
      min: 0,
      max: 20,
      defaultValue: DEFAULT_Z_LEVELS.buildingsOffset,
      storeSetter: 'setZBuildingsOffset',
    },
  },
  Roads: {
    roadWidthMain: {
      min: 1,
      max: 30,
      defaultValue: DEFAULT_ROAD_WIDTHS.main,
      storeSetter: 'setRoadWidthMain',
    },
    roadWidthMajor: {
      min: 1,
      max: 20,
      defaultValue: DEFAULT_ROAD_WIDTHS.major,
      storeSetter: 'setRoadWidthMajor',
    },
    roadWidthMinor: {
      min: 0.5,
      max: 10,
      defaultValue: DEFAULT_ROAD_WIDTHS.minor,
      storeSetter: 'setRoadWidthMinor',
    },
  },
  Materials: {
    buildingRoughness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.buildingRoughness,
      storeSetter: 'setBuildingRoughness',
    },
    buildingMetalness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.buildingMetalness,
      storeSetter: 'setBuildingMetalness',
    },
    seaRoughness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.seaRoughness,
      storeSetter: 'setSeaRoughness',
    },
    seaMetalness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.seaMetalness,
      storeSetter: 'setSeaMetalness',
    },
    parksRoughness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.parksRoughness,
      storeSetter: 'setParksRoughness',
    },
    parksMetalness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.parksMetalness,
      storeSetter: 'setParksMetalness',
    },
    riverRoughness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.riverRoughness,
      storeSetter: 'setRiverRoughness',
    },
    riverMetalness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.riverMetalness,
      storeSetter: 'setRiverMetalness',
    },
    roadRoughness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.roadRoughness,
      storeSetter: 'setRoadRoughness',
    },
    roadMetalness: {
      min: 0,
      max: 1,
      defaultValue: DEFAULT_MATERIAL_PROPS.roadMetalness,
      storeSetter: 'setRoadMetalness',
    },
  },
  Camera: {
    cameraFov: { min: 20, max: 120, defaultValue: 45, storeSetter: 'setCameraFov' },
    cameraNear: { min: 0.1, max: 100, defaultValue: 0.1, storeSetter: 'setCameraNear' },
    cameraFar: { min: 100, max: 50000, defaultValue: 10000, storeSetter: 'setCameraFar' },
    orbitMinDistance: { min: 1, max: 500, defaultValue: 10, storeSetter: 'setOrbitMinDistance' },
    orbitMaxDistance: {
      min: 100,
      max: 50000,
      defaultValue: 10000,
      storeSetter: 'setOrbitMaxDistance',
    },
  },
  Environment: {
    environmentPresetIndex: {
      min: 0,
      max: ENVIRONMENT_PRESETS.length - 1,
      defaultValue: DEFAULT_ENVIRONMENT_PRESET_INDEX,
      storeSetter: 'setEnvironmentPresetIndex',
    },
  },
  'Post-processing': {
    fogDensity: { min: 0, max: 0.01, defaultValue: 0, storeSetter: 'setFogDensity' },
    fogColorR: { min: 0, max: 1, defaultValue: 0.53, storeSetter: 'setFogColorR' },
    fogColorG: { min: 0, max: 1, defaultValue: 0.81, storeSetter: 'setFogColorG' },
    fogColorB: { min: 0, max: 1, defaultValue: 0.92, storeSetter: 'setFogColorB' },
    toneMappingExposure: {
      min: 0.1,
      max: 3,
      defaultValue: 1.0,
      storeSetter: 'setToneMappingExposure',
    },
    vignetteIntensity: { min: 0, max: 1, defaultValue: 0, storeSetter: 'setVignetteIntensity' },
    vignetteOffset: { min: 0, max: 1, defaultValue: 0.5, storeSetter: 'setVignetteOffset' },
  },
 Debug: {
 showBoundingBox: { min: 0, max: 1, defaultValue: 1, storeSetter: 'setShowBoundingBox' },
 showWireframe: { min: 0, max: 1, defaultValue: 0, storeSetter: 'setShowWireframe' },
 },
 'Day/Night': {
 useRealTime: { min: 0, max: 1, defaultValue: 1, storeSetter: 'setUseRealTime' },
 timeOfDay: { min: 0, max: 24, defaultValue: 12, storeSetter: 'setTimeOfDay' },
 timeSpeed: { min: 0, max: 100, defaultValue: 1, storeSetter: 'setTimeSpeed' },
 },
} as const satisfies Record<string, Record<string, TheatrePropertyConfig>>;

export type TheatreGroupName = keyof typeof THEATRE_GROUPS;
export const THEATRE_GROUP_NAMES = Object.keys(THEATRE_GROUPS) as TheatreGroupName[];

export type TheatrePropertyKey = {
  [G in TheatreGroupName]: keyof (typeof THEATRE_GROUPS)[G];
}[TheatreGroupName] &
  string;

// Flat view of all properties — kept for store sync loop (iterates all keys uniformly)
export const THEATRE_PROPERTIES: Record<TheatrePropertyKey, TheatrePropertyConfig> =
  Object.fromEntries(
    THEATRE_GROUP_NAMES.flatMap(g => Object.entries(THEATRE_GROUPS[g])),
  ) as unknown as Record<TheatrePropertyKey, TheatrePropertyConfig>;

export interface TheatreValues {
  // Lighting
  sunAngle: number;
  sunElevation: number;
  ambientIntensity: number;
  directionalIntensity: number;
  // Sky
  skyTurbidity: number;
  skyRayleigh: number;
  skyMieCoefficient: number;
  skyMieDirectionalG: number;
  // Z Layers
  zGround: number;
  zParks: number;
  zSea: number;
  zRiver: number;
  zMinorRoads: number;
  zMajorRoads: number;
  zMainRoads: number;
  zBuildingsOffset: number;
  // Roads
  roadWidthMain: number;
  roadWidthMajor: number;
  roadWidthMinor: number;
  // Materials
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
  // Camera
  cameraFov: number;
  cameraNear: number;
  cameraFar: number;
  orbitMinDistance: number;
  orbitMaxDistance: number;
  // Environment
  environmentPresetIndex: number;
  // Post-processing
  fogDensity: number;
  fogColorR: number;
  fogColorG: number;
  fogColorB: number;
  toneMappingExposure: number;
  vignetteIntensity: number;
  vignetteOffset: number;
 // Debug
 showBoundingBox: number;
 showWireframe: number;
 // Day/Night Cycle
 useRealTime: number;
 timeOfDay: number;
 timeSpeed: number;
}

export const THEATRE_PROPERTY_KEYS = Object.keys(THEATRE_PROPERTIES) as TheatrePropertyKey[];

export function getTheatrePropertyKeys(): TheatrePropertyKey[] {
  return THEATRE_PROPERTY_KEYS;
}

export function generateGroupConfig(
  groupName: TheatreGroupName,
  values: TheatreValues,
): Record<string, ReturnType<typeof types.number>> {
  const group = THEATRE_GROUPS[groupName];
  const config: Record<string, ReturnType<typeof types.number>> = {};
  for (const key of Object.keys(group) as TheatrePropertyKey[]) {
    const { min, max } = (group as Record<string, TheatrePropertyConfig>)[key];
    config[key] = types.number(values[key], { range: [min, max] });
  }
  return config;
}

/** @deprecated Use generateGroupConfig — kept for test compatibility */
export function generateTheatreObjectConfig(
  values: TheatreValues,
): Record<string, ReturnType<typeof types.number>> {
  const config: Record<string, ReturnType<typeof types.number>> = {};
  for (const key of THEATRE_PROPERTY_KEYS) {
    const { min, max } = THEATRE_PROPERTIES[key];
    config[key] = types.number(values[key], { range: [min, max] });
  }
  return config;
}

export function valuesAreEqual(a: TheatreValues, b: TheatreValues): boolean {
  const EPSILON = 0.001;
  return THEATRE_PROPERTY_KEYS.every(key => Math.abs(a[key] - b[key]) < EPSILON);
}

export function getDefaultValues(): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    values[key] = THEATRE_PROPERTIES[key].defaultValue;
  }
  return values;
}

export function buildTheatreValues(source: Record<string, number>): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    values[key] = source[key];
  }
  return values;
}
