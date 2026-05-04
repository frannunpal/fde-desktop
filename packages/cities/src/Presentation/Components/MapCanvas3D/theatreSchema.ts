import { types } from '@theatre/core';

// ============================================================================
// TheatrePropertyConfig — discriminated union supporting number | boolean | color | select
// ============================================================================

export type TheatrePropertyConfig =
  | { kind: 'number'; min: number; max: number; defaultValue: number; storeSetter: string; nudgeMultiplier?: number }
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
    ambientIntensity: numberConfig(0, 3, 0.6, 'setAmbientIntensity'),
    directionalIntensity: numberConfig(0, 3, 0.8, 'setDirectionalIntensity'),
    baseAmbientIntensity: numberConfig(0, 1, 0.05, 'setBaseAmbientIntensity'),
    shadowMapSize: selectConfig('2048', ['512', '1024', '2048', '4096'], 'setShadowMapSize'),
    shadowBias: numberConfig(-0.001, 0.001, -0.0001, 'setShadowBias'),
    shadowCameraSize: numberConfig(50, 1000, 200, 'setShadowCameraSize'),
    shadowCameraFar: numberConfig(100, 2000, 500, 'setShadowCameraFar'),
  },
  Sky: {
    turbidity: numberConfig(1, 20, 1, 'setTurbidity'),
    rayleigh: numberConfig(0, 10, 0.5, 'setRayleigh'),
    mieCoefficient: numberConfig(0, 0.1, 0.005, 'setMieCoefficient'),
    mieDirectionalG: numberConfig(0, 1, 0.8, 'setMieDirectionalG'),
    skyDistance: numberConfig(1000, 1000000, 450000, 'setSkyDistance'),
  },
  Stars: {
    starsRadius: numberConfig(100, 10000, 2000, 'setStarsRadius'),
    starsDepth: numberConfig(50, 5000, 500, 'setStarsDepth'),
    starsCount: numberConfig(100, 20000, 5000, 'setStarsCount', 100),
    starsFactor: numberConfig(1, 12, 6, 'setStarsFactor'),
    starsSaturation: numberConfig(0, 1, 0.5, 'setStarsSaturation'),
    starsSpeed: numberConfig(0, 3, 0.5, 'setStarsSpeed'),
    starsFade: boolConfig(true, 'setStarsFade'),
  },
  Fog: {
    fogDensity: numberConfig(0, 0.01, 0.0002, 'setFogDensity'),
    fogNear: numberConfig(0, 500, 50, 'setFogNear'),
    fogFar: numberConfig(100, 2000, 800, 'setFogFar'),
  },
  'Post-processing': {
    bloomIntensity: numberConfig(0, 2, 0.5, 'setBloomIntensity'),
    bloomThreshold: numberConfig(0, 2, 0.8, 'setBloomThreshold'),
    bloomRadius: numberConfig(0, 2, 0.4, 'setBloomRadius'),
    bloomLuminanceSmoothing: numberConfig(0, 1, 0.9, 'setBloomLuminanceSmoothing'),
    bloomMipmapBlur: boolConfig(true, 'setBloomMipmapBlur'),
    vignetteIntensity: numberConfig(0, 1, 0.3, 'setVignetteIntensity'),
    vignetteOffset: numberConfig(0, 1, 0.3, 'setVignetteOffset'),
    toneMappingExposure: numberConfig(0.1, 3, 1.0, 'setToneMappingExposure'),
    toneMappingWhitePoint: numberConfig(1, 16, 4.0, 'setToneMappingWhitePoint'),
    toneMappingMode: selectConfig(
      'ACES_FILMIC',
      [
        'LINEAR',
        'REINHARD',
        'REINHARD2',
        'REINHARD2_ADAPTIVE',
        'UNCHARTED2',
        'OPTIMIZED_CINEON',
        'CINEON',
        'ACES_FILMIC',
        'AGX',
        'NEUTRAL',
      ],
      'setToneMappingMode',
    ),
    smaaEnabled: boolConfig(true, 'setSmaaEnabled'),
    smaaPreset: selectConfig('MEDIUM', ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'], 'setSmaaPreset'),
  },
  Camera: {
    cameraFov: numberConfig(10, 120, 45, 'setCameraFov'),
    cameraNear: numberConfig(0.1, 100, 1, 'setCameraNear'),
    cameraFar: numberConfig(1000, 100000, 10000, 'setCameraFar'),
    orbitMinDistance: numberConfig(1, 500, 10, 'setOrbitMinDistance'),
    orbitMaxDistance: numberConfig(100, 50000, 10000, 'setOrbitMaxDistance'),
    orbitDampingFactor: numberConfig(0, 0.2, 0.05, 'setOrbitDampingFactor'),
    orbitMaxPolarAngle: numberConfig(0, 1.5708, 1.5608, 'setOrbitMaxPolarAngle'),
    orbitMinPolarAngle: numberConfig(0, 1.5708, 0.1, 'setOrbitMinPolarAngle'),
  },
  Debug: {
    showBoundingBox: boolConfig(true, 'setShowBoundingBox'),
    showWireframe: boolConfig(false, 'setShowWireframe'),
    enableShadows: boolConfig(false, 'setEnableShadows'),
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
  baseAmbientIntensity: number;
  shadowMapSize: string;
  shadowBias: number;
  shadowCameraSize: number;
  shadowCameraFar: number;
  // Sky
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  skyDistance: number;
  // Stars
  starsRadius: number;
  starsDepth: number;
  starsCount: number;
  starsFactor: number;
  starsSaturation: number;
  starsSpeed: number;
  starsFade: boolean;
  // Fog
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  // Post-processing
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  bloomLuminanceSmoothing: number;
  bloomMipmapBlur: boolean;
  vignetteIntensity: number;
  vignetteOffset: number;
  toneMappingExposure: number;
  toneMappingWhitePoint: number;
  toneMappingMode: string;
  smaaEnabled: boolean;
  smaaPreset: string;
  // Camera
  cameraFov: number;
  cameraNear: number;
  cameraFar: number;
  orbitMinDistance: number;
  orbitMaxDistance: number;
  orbitDampingFactor: number;
  orbitMaxPolarAngle: number;
  orbitMinPolarAngle: number;
  // Debug
  showBoundingBox: boolean;
  showWireframe: boolean;
  enableShadows: boolean;
}

export const THEATRE_PROPERTY_KEYS = Object.keys(THEATRE_PROPERTIES) as TheatrePropertyKey[];

export function getTheatrePropertyKeys(): TheatrePropertyKey[] {
  return THEATRE_PROPERTY_KEYS;
}

// ============================================================================
// Color conversion helpers (hex ↔ Theatre rgba)
// ============================================================================

export interface RgbaValue {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Parse a hex color string to Theatre rgba format (0-1 floats) */
export function hexToRgba(hex: string): RgbaValue {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
    a: 1,
  };
}

/** Convert Theatre rgba format (0-1 floats) back to hex */
export function rgbaToHex(rgba: RgbaValue): string {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const r = Math.round(clamp(rgba.r) * 255);
  const g = Math.round(clamp(rgba.g) * 255);
  const b = Math.round(clamp(rgba.b) * 255);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ============================================================================
// Group config generation for Theatre.js
// ============================================================================

export function generateGroupConfig(
  groupName: TheatreGroupName,
  values: TheatreValues,
): Record<string, unknown> {
  const group = THEATRE_GROUPS[groupName];
  const config: Record<string, unknown> = {};
  for (const key of Object.keys(group) as TheatrePropertyKey[]) {
    const cfg = (group as Record<string, TheatrePropertyConfig>)[key];
    switch (cfg.kind) {
      case 'number':
        config[key] = types.number(values[key] as number, { range: [cfg.min, cfg.max] });
        break;
      case 'boolean':
        if (typeof values[key] !== 'boolean') {
          console.error('[Theatre generateGroupConfig] boolean expected for key:', key, 'got:', values[key], 'typeof:', typeof values[key]);
        }
        config[key] = types.boolean(values[key] as boolean);
        break;
      case 'color': {
        const rgba = hexToRgba(values[key] as string);
        // @ts-ignore — rgba exists at runtime in @theatre/core but is not in bundled types
        config[key] = types.rgba({ r: rgba.r, g: rgba.g, b: rgba.b, a: rgba.a });
        break;
      }
      case 'select': {
        // @ts-ignore — stringLiteral exists at runtime in @theatre/core but is not in bundled types
        const optionsObj = Object.fromEntries(cfg.options.map(o => [o, o]));
        // @ts-ignore
        config[key] = types.stringLiteral(values[key] as string, optionsObj);
        break;
      }
    }
  }
  return config as ReturnType<typeof generateGroupConfig>;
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
    // @ts-ignore — TheatreValues uses Record<keyof, never> mapped type, so indexing gives `never`
    (values as Record<string, string | number | boolean>)[key] = cfg.defaultValue;
  }
  return values;
}

export function buildTheatreValues(source: Partial<TheatreValues> & Record<string, unknown>): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    // @ts-ignore — TheatreValues uses Record<keyof, never> mapped type, so indexing gives `never`
    const val = source[key];
    // Validate boolean fields
    const cfg = THEATRE_PROPERTIES[key];
    if (cfg.kind === 'boolean' && typeof val !== 'boolean') {
      console.error('[buildTheatreValues] boolean field', key, 'got non-boolean:', val, 'typeof:', typeof val);
    }
    (values as unknown as Record<string, string | number | boolean>)[key] = val as string | number | boolean;
  }
  return values;
}
