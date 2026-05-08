// ============================================================================
// Group config generation for Theatre.js
// ============================================================================

// @theatre/core types — kept for documentation purposes
// import { types } from '@theatre/core';

// ============================================================================
// TheatrePropertyConfig — discriminated union supporting number | boolean | color | select
// ============================================================================

export type TheatrePropertyConfig =
  | {
      kind: 'number';
      min: number;
      max: number;
      defaultValue: number;
      storeSetter: string;
      nudgeMultiplier?: number;
    }
  | { kind: 'boolean'; defaultValue: boolean; storeSetter: string }
  | { kind: 'color'; defaultValue: string /* hex */; storeSetter: string }
  | { kind: 'select'; defaultValue: string; options: readonly string[]; storeSetter: string };

// Backwards-compatible constructor helpers (preserves existing group entries clean)
export function numberConfig(
  min: number,
  max: number,
  defaultValue: number,
  storeSetter: string,
  nudgeMultiplier?: number,
): TheatrePropertyConfig {
  return { kind: 'number', min, max, defaultValue, storeSetter, nudgeMultiplier };
}
export function boolConfig(defaultValue: boolean, storeSetter: string): TheatrePropertyConfig {
  return { kind: 'boolean', defaultValue, storeSetter };
}
export function colorConfig(defaultValue: string, storeSetter: string): TheatrePropertyConfig {
  return { kind: 'color', defaultValue, storeSetter };
}
export function selectConfig(
  defaultValue: string,
  options: readonly string[],
  storeSetter: string,
): TheatrePropertyConfig {
  return { kind: 'select', defaultValue, options, storeSetter };
}

// ============================================================================
// Groups — each becomes a separate Theatre object in the panel
// ============================================================================

export const THEATRE_GROUPS = {
  Lighting: {
    sunAngle: numberConfig(0, 360, 225, 'setSunAngle'),
    sunElevation: numberConfig(0, 90, 45, 'setSunElevation'),
    sunColor: colorConfig('#ffee88', 'setSunColor'),
    ambientIntensity: numberConfig(0, 3, 0.6, 'setAmbientIntensity'),
    directionalIntensity: numberConfig(0, 3, 0.8, 'setDirectionalIntensity'),
  },
  Sky: {
    turbidity: numberConfig(1, 20, 1, 'setTurbidity'),
    rayleigh: numberConfig(0, 10, 0.5, 'setRayleigh'),
    mieCoefficient: numberConfig(0, 0.1, 0.005, 'setMieCoefficient'),
    mieDirectionalG: numberConfig(0, 1, 0.8, 'setMieDirectionalG'),
  },

  Fog: {
    fogDensity: numberConfig(0, 0.01, 0.0002, 'setFogDensity'),
    fogNear: numberConfig(0, 500, 50, 'setFogNear'),
    fogFar: numberConfig(100, 2000, 800, 'setFogFar'),
  },
  Scene: {
    buildingsEnabled: boolConfig(true, 'setBuildingsEnabled'),
    roadsEnabled: boolConfig(true, 'setRoadsEnabled'),
    parksEnabled: boolConfig(true, 'setParksEnabled'),
    riverEnabled: boolConfig(true, 'setRiverEnabled'),
    seaEnabled: boolConfig(true, 'setSeaEnabled'),
  },
  'Post-processing': {
    vignetteIntensity: numberConfig(0, 1, 0.3, 'setVignetteIntensity'),
    vignetteOffset: numberConfig(0, 1, 0.3, 'setVignetteOffset'),
    toneMappingExposure: numberConfig(0.1, 3, 1.0, 'setToneMappingExposure'),
  },
  Camera: {
    camLat: numberConfig(-90, 90, 39.17, 'setCamLat'),
    camLon: numberConfig(-180, 180, -3.02, 'setCamLon'),
    camZoom: numberConfig(0, 22, 14, 'setCamZoom'),
    camPitch: numberConfig(0, 85, 45, 'setCamPitch'),
    camBearing: numberConfig(-180, 180, 0, 'setCamBearing'),
  },
  Atmosphere: {
    skyEnabled: boolConfig(true, 'setSkyEnabled'),
    skyOpacity: numberConfig(0, 1, 0.85, 'setSkyOpacity'),
    cloudEnabled: boolConfig(true, 'setCloudEnabled'),
    cloudOpacity: numberConfig(0, 1, 0.12, 'setCloudOpacity'),
    terrainEnabled: boolConfig(true, 'setTerrainEnabled'),
    terrainExaggeration: numberConfig(0, 3, 1.2, 'setTerrainExaggeration'),
  },
  Debug: {
    enableShadows: boolConfig(false, 'setEnableShadows'),
    mapStyle: selectConfig(
      'mapbox_standard',
      ['openfree', 'mapbox_standard', 'mapbox_street', 'mapbox_dark', 'mapbox_satellite'],
      'setMapStyle',
    ),
  },
} as const satisfies Record<string, Record<string, TheatrePropertyConfig>>;

export type TheatreGroupName = keyof typeof THEATRE_GROUPS;
export const THEATRE_GROUP_NAMES = Object.keys(THEATRE_GROUPS) as TheatreGroupName[];

export type TheatrePropertyKey = {
  [G in TheatreGroupName]: keyof (typeof THEATRE_GROUPS)[G];
}[TheatreGroupName] &
  string;

// Flat view of all properties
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
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  // Fog
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  // Camera
  camLat: number;
  camLon: number;
  camZoom: number;
  camPitch: number;
  camBearing: number;

  // Scene
  buildingsEnabled: boolean;
  roadsEnabled: boolean;
  parksEnabled: boolean;
  riverEnabled: boolean;
  seaEnabled: boolean;

  // Atmosphere
  skyEnabled: boolean;
  skyOpacity: number;
  cloudEnabled: boolean;
  cloudOpacity: number;
  terrainEnabled: boolean;
  terrainExaggeration: number;

  // Post-processing
  vignetteIntensity: number;
  vignetteOffset: number;
  toneMappingExposure: number;
  // Camera
  // Debug
}

export const THEATRE_PROPERTY_KEYS = Object.keys(THEATRE_PROPERTIES) as TheatrePropertyKey[];

export function getTheatrePropertyKeys(): TheatrePropertyKey[] {
  return THEATRE_PROPERTY_KEYS;
}

// ============================================================================
// Value comparison
// ============================================================================

export function valuesAreEqual(a: TheatreValues, b: TheatreValues): boolean {
  const EPSILON = 0.001;
  return THEATRE_PROPERTY_KEYS.every(key => {
    const aVal = a[key];
    const bVal = b[key];
    if (typeof aVal === 'boolean' || typeof bVal === 'boolean') {
      return aVal === bVal;
    }
    if (typeof aVal === 'string') {
      return aVal === bVal;
    }
    return Math.abs((aVal as number) - (bVal as number)) < EPSILON;
  });
}

export function getDefaultValues(): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    const cfg = THEATRE_PROPERTIES[key];
    // @ts-expect-error — TheatreValues uses Record<keyof, never> mapped type, so indexing gives `never`
    (values as Record<string, string | number | boolean>)[key] = cfg.defaultValue;
  }
  return values;
}

export function buildTheatreValues(
  source: Partial<TheatreValues> & Record<string, unknown>,
): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    // @ts-expect-error — TheatreValues uses Record<keyof, never> mapped type, so indexing gives `never`
    const val = source[key];
    const cfg = THEATRE_PROPERTIES[key];
    // Use defaultValue when source doesn't provide a value
    const resolvedVal = val !== undefined ? val : cfg.defaultValue;
    // Validate boolean fields
    if (cfg.kind === 'boolean' && typeof resolvedVal !== 'boolean') {
      console.error(
        '[buildTheatreValues] boolean field',
        key,
        'got non-boolean:',
        resolvedVal,
        'typeof:',
        typeof resolvedVal,
      );
    }
    (values as unknown as Record<string, string | number | boolean>)[key] = resolvedVal as
      | string
      | number
      | boolean;
  }
  return values;
}
