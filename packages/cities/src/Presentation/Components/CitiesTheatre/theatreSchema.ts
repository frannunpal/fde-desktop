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
  | { kind: 'select'; defaultValue: string; options: readonly string[]; storeSetter: string }
  | { kind: 'date'; defaultValue: string | null; storeSetter: string };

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
export function dateConfig(storeSetter: string): TheatrePropertyConfig {
  return { kind: 'date', defaultValue: null as string | null, storeSetter };
}

// ============================================================================
// Groups — each becomes a separate Theatre object in the panel
// ============================================================================

export const THEATRE_GROUPS = {
  Lighting: {
    sunAngle: numberConfig(0, 360, 135, 'setSunAngle'), // Southeast (135°) = mid-morning
    sunElevation: numberConfig(0, 90, 35, 'setSunElevation'), // ~35° elevation = balanced shadows
    sunColor: colorConfig('#fcf7e7', 'setSunColor'), // warm white mid-morning
    ambientIntensity: numberConfig(0, 3, 0.2, 'setAmbientIntensity'), // Baja para no aplanar
    directionalIntensity: numberConfig(0, 3, 1.5, 'setDirectionalIntensity'), // Más contraste
  },
  // Sky group removed — Three.js sky params (turbidity, rayleigh, mie) no longer used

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
    wireframeColor: colorConfig('#4a4a55', 'setWireframeColor'),
  },
  'Post-processing': {
    vignetteEnabled: boolConfig(true, 'setVignetteEnabled'),
    vignetteIntensity: numberConfig(0, 0.5, 0.0425, 'setVignetteIntensity'),
    vignetteOffset: numberConfig(0, 1, 0.3, 'setVignetteOffset'),
    toneMappingExposure: numberConfig(0.1, 3, 1.0, 'setToneMappingExposure'),
    toneMappingContrast: numberConfig(0, 2, 1.0, 'setToneMappingContrast'),
    toneMappingSaturation: numberConfig(0, 2, 1.0, 'setToneMappingSaturation'),
  },
  Camera: {
    camLat: numberConfig(-90, 90, 39.17, 'setCamLat'),
    camLon: numberConfig(-180, 180, -3.02, 'setCamLon'),
    camZoom: numberConfig(0, 22, 14, 'setCamZoom'),
    camPitch: numberConfig(0, 85, 45, 'setCamPitch'),
    camBearing: numberConfig(-180, 180, 0, 'setCamBearing'),
  },
  Atmosphere: {
    terrainEnabled: boolConfig(true, 'setTerrainEnabled'),
    terrainExaggeration: numberConfig(0, 2, 1.0, 'setTerrainExaggeration'),
  },
  Buildings: {
    buildingsOpacity: numberConfig(0, 1, 1, 'setBuildingsOpacity'),
    buildingTint: colorConfig('#ffffff', 'setBuildingTint'),
    buildingShininess: numberConfig(0, 1, 0, 'setBuildingShininess'),
    buildingWireframe: boolConfig(false, 'setBuildingWireframe'),
    windowEmissiveIntensity: numberConfig(0, 5, 0, 'setWindowEmissiveIntensity'),
    windowLitFraction: numberConfig(0, 1, 0.5, 'setWindowLitFraction'),
    windowReflectionIntensity: numberConfig(0, 1, 0.45, 'setWindowReflectionIntensity'),
    windowGridScale: numberConfig(0.1, 2, 0.5, 'setWindowGridScale'),
    floorHeight: numberConfig(2, 6, 3.5, 'setFloorHeight'),
    windowEmissiveColor: colorConfig('#ffcc88', 'setWindowEmissiveColor'),
    // Normal perturbation
    normalStrength: numberConfig(0, 1, 0.2, 'setNormalStrength'),
    cementRelief: numberConfig(0, 0.5, 0.15, 'setCementRelief'),
    // Curvature AO
    aoCavityStrength: numberConfig(0, 0.5, 0.2, 'setAoCavityStrength'),
  },
  Scanner: {
    scannerEnabled: boolConfig(false, 'setScannerEnabled'),
    scanColor: colorConfig('#00ccff', 'setScanColor'),
    scanSpeed: numberConfig(0.1, 3, 0.7, 'setScanSpeed', 0.1),
    dotColor: colorConfig('#436e84', 'setDotColor'),
    dotDensity: numberConfig(2, 24, 12, 'setDotDensity', 1),
    dotOpacity: numberConfig(0, 1, 0.4, 'setDotOpacity'),
  },
  Roads: {
    roadsOpacity: numberConfig(0, 1, 1, 'setRoadsOpacity'),
    roadColor: colorConfig('#aaaaaa', 'setRoadColor'),
  },
  Water: {
    riverOpacity: numberConfig(0, 1, 1, 'setRiverOpacity'),
    riverColor: colorConfig('#1e78c8', 'setRiverColor'),
    seaOpacity: numberConfig(0, 1, 1, 'setSeaOpacity'),
    seaColor: colorConfig('#1a6ea0', 'setSeaColor'),
  },
  Parks: {
    parksOpacity: numberConfig(0, 1, 1, 'setParksOpacity'),
    parkColor: colorConfig('#50a050', 'setParkColor'),
  },
  Calendar: {
    simulationDate: dateConfig('setSimulationDate'),
  },
  Debug: {
    mapStyle: selectConfig(
      'game',
      [
        'openfree',
        'mapbox_standard',
        'mapbox_street',
        'mapbox_dark',
        'mapbox_satellite',
        'cool_custom',
        'clean_standard',
        'game',
      ],
      'setMapStyle',
    ),
  },
} as const satisfies Record<string, Record<string, TheatrePropertyConfig>>;

// ============================================================================
// Scene Tree — Blender-style hierarchy referencing THEATRE_GROUPS by key
// ============================================================================

export interface SceneTreeNode {
  id: string;
  label: string;
  /** Icon mapping for tree display */
  type: 'group' | 'mesh' | 'light' | 'camera' | 'environment' | 'effect';
  icon: string;
  /** Visibility toggle binding (eye icon). Store getter/setter keys. */
  visibility?: { getter: string; setter: string };
  /** Property keys from THEATRE_GROUPS shown when this node is selected */
  properties?: string[];
  /** WIP status — shows 🚧 badge in the tree */
  status?: 'wip';
  children?: SceneTreeNode[];
}

export const SCENE_TREE: SceneTreeNode[] = [
  {
    id: 'environment',
    label: 'Environment',
    type: 'group',
    icon: '🌍',
    children: [
      {
        id: 'terrain',
        label: 'Terrain',
        type: 'mesh',
        icon: '⛰️',
        visibility: { getter: 'terrainEnabled', setter: 'setTerrainEnabled' },
        properties: ['terrainExaggeration'],
      },
      {
        id: 'fog',
        label: 'Fog',
        type: 'environment',
        icon: '🌫️',
        properties: ['fogDensity', 'fogNear', 'fogFar'],
      },
    ],
  },
  {
    id: 'city',
    label: 'City',
    type: 'group',
    icon: '🏙️',
    children: [
      {
        id: 'buildings',
        label: 'Buildings',
        type: 'mesh',
        icon: '🏢',
        visibility: { getter: 'buildingsEnabled', setter: 'setBuildingsEnabled' },
        properties: ['buildingsOpacity', 'wireframeColor'],
      },
      {
        id: 'scanner',
        label: 'Scanner',
        type: 'effect',
        icon: '📡',
        properties: [
          'scannerEnabled',
          'scanColor',
          'scanSpeed',
          'dotColor',
          'dotDensity',
          'dotOpacity',
        ],
      },
      {
        id: 'roads',
        label: 'Roads',
        type: 'mesh',
        icon: '🛣️',
        visibility: { getter: 'roadsEnabled', setter: 'setRoadsEnabled' },
        properties: ['roadsOpacity'],
      },
      {
        id: 'parks',
        label: 'Parks',
        type: 'mesh',
        icon: '🌳',
        visibility: { getter: 'parksEnabled', setter: 'setParksEnabled' },
        properties: ['parksOpacity'],
      },
      {
        id: 'river',
        label: 'River',
        type: 'mesh',
        icon: '🌊',
        visibility: { getter: 'riverEnabled', setter: 'setRiverEnabled' },
        properties: ['riverOpacity'],
      },
      {
        id: 'sea',
        label: 'Sea',
        type: 'mesh',
        icon: '🌊',
        visibility: { getter: 'seaEnabled', setter: 'setSeaEnabled' },
        properties: ['seaOpacity'],
      },
    ],
  },
  {
    id: 'lighting',
    label: 'Lighting',
    type: 'group',
    icon: '💡',
    children: [
      {
        id: 'ambient-light',
        label: 'Ambient Light',
        type: 'light',
        icon: '💡',
        visibility: { getter: 'ambientLightEnabled', setter: 'setAmbientLightEnabled' },
        properties: ['ambientIntensity'],
      },
      {
        id: 'sun',
        label: 'Sun',
        type: 'light',
        icon: '☀️',
        properties: ['sunAngle', 'sunElevation', 'sunColor', 'directionalIntensity'],
        status: 'wip',
      },
    ],
  },
  {
    id: 'camera',
    label: 'Camera',
    type: 'camera',
    icon: '📷',
    properties: ['camLat', 'camLon', 'camZoom', 'camPitch', 'camBearing'],
  },
  {
    id: 'effects',
    label: 'Effects',
    type: 'group',
    icon: '✨',
    children: [
      {
        id: 'vignette',
        label: 'Vignette',
        type: 'effect',
        icon: '🎨',
        properties: ['vignetteEnabled', 'vignetteIntensity', 'vignetteOffset'],
      },
      {
        id: 'tone-mapping',
        label: 'Tone Mapping',
        type: 'effect',
        icon: '🎨',
        properties: ['toneMappingExposure'],
      },
    ],
  },
];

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
  sunColor: string;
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
  wireframeColor: string;

  // Atmosphere
  terrainEnabled: boolean;
  terrainExaggeration: number;

  // Post-processing
  vignetteEnabled: boolean;
  vignetteIntensity: number;
  vignetteOffset: number;
  toneMappingExposure: number;
    toneMappingContrast: number;
    toneMappingSaturation: number;
    // Effect markers
  buildingsOpacity: number;
  buildingTint: string;
  buildingShininess: number;
  buildingWireframe: boolean;
  // Window uniforms
  windowEmissiveIntensity: number;
  windowLitFraction: number;
  windowReflectionIntensity: number;
  windowGridScale: number;
  floorHeight: number;
  windowEmissiveColor: string;
  // Normal perturbation
  normalStrength: number;
  cementRelief: number;
  // Curvature AO
  aoCavityStrength: number;
  // Scanner
  scannerEnabled: boolean;
  scanColor: string;
  scanSpeed: number;
  dotColor: string;
  dotDensity: number;
  dotOpacity: number;
  // Roads
  roadsOpacity: number;
  roadColor: string;
  // Water
  riverOpacity: number;
  riverColor: string;
  seaOpacity: number;
  seaColor: string;
  // Parks
  parksOpacity: number;
  parkColor: string;
  // Camera
  // Debug
  mapStyle: string;

  // Calendar
  simulationDate: string | null;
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
    if (aVal === null || bVal === null) {
      return aVal === bVal;
    }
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
