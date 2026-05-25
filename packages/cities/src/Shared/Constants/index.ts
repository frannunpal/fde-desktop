/**
 * Constants - Global constants for city generation
 *
 * @see MapGenerator/src/ts/util.ts
 */

export * from './generationSizes';
export * from './materialDefaults';
export * from './roadWidths';
export * from './zLevels';
export * from './viewModes';

/**
 * Factor to extend streamlines beyond screen bounds
 * This ensures buildings reach the edge of the viewport
 */
export const DRAW_INFLATE_AMOUNT = 1.2;

/**
 * Minimum drag distance in pixels for handle manipulation
 */
export const MIN_DRAG_DISTANCE = 50;

/**
 * Diameter of tensor visualization glyphs (cross markers)
 * Used in DebugRenderer for drawing tensor field
 */
export const TENSOR_LINE_DIAMETER = 20;

/**
 * Scale factor for tensor field spawn positions
 * Fields are placed within this fraction of world bounds
 */
export const TENSOR_SPAWN_SCALE = 0.7;

/**
 * Default streamline generation parameters
 */
export const DEFAULT_STREAMLINE_PARAMS = {
  /** Streamline seed separating distance */
  dsep: 20,
  /** Streamline integration separating distance */
  dtest: 15,
  /** Integration step size */
  dstep: 1,
  /** How far to look to join circles */
  dcirclejoin: 5,
  /** How far to look ahead to join up dangling streamlines */
  dlookahead: 40,
  /** Angle to join roads in radians */
  joinangle: 0.1,
  /** Max failed seed attempts before giving up */
  seedTries: 300,
  /** Simplification tolerance for streamline points */
  simplifyTolerance: 0.5,
  /** Chance of early collision (0-1) */
  collideEarly: 0,
} as const;

/**
 * Water generation parameters
 */
export const DEFAULT_WATER_PARAMS = {
  coast: {
    pathIterations: 10000,
    simplifyTolerance: 10,
  },
  river: {
    bankSize: 10,
    size: 5,
  },
} as const;

/**
 * Road hierarchy parameters
 */
export const DEFAULT_ROAD_PARAMS = {
  main: {
    dsep: 400,
    dtest: 200,
    dlookahead: 500,
  },
  major: {
    dsep: 100,
    dtest: 30,
    dlookahead: 200,
  },
  minor: {
    dsep: 20,
    dtest: 15,
    dlookahead: 40,
  },
} as const;

/**
 * Building generation parameters
 */
export const DEFAULT_BUILDING_PARAMS = {
  maxLength: 20,
  minArea: 50,
  shrinkSpacing: 4,
  chanceNoDivide: 0.05,
} as const;

/**
 * Zoom limits for the domain controller
 */
export const ZOOM_LIMITS = {
  min: 0.3,
  max: 20,
} as const;

/**
 * World dimensions for generation
 */
export const DEFAULT_WORLD_DIMENSIONS = {
  width: 800,
  height: 600,
} as const;

/**
 * Generation phases for progress tracking
 */
export const GENERATION_PHASES = {
  initializing: { weight: 0.0, label: 'Initializing...' },
  'tensor-field': { weight: 0.1, label: 'Creating tensor field...' },
  coastline: { weight: 0.2, label: 'Generating coastline...' },
  river: { weight: 0.25, label: 'Generating river...' },
  'main-roads': { weight: 0.4, label: 'Tracing main roads...' },
  'major-roads': { weight: 0.5, label: 'Tracing major roads...' },
  'big-parks': { weight: 0.55, label: 'Creating big parks...' },
  'minor-roads': { weight: 0.6, label: 'Tracing minor roads...' },
  'small-parks': { weight: 0.68, label: 'Creating small parks...' },
  intersections: { weight: 0.69, label: 'Finding intersections...' },
  blocks: { weight: 0.7, label: 'Finding blocks...' },
  shrink: { weight: 0.75, label: 'Shrinking lots...' },
  divide: { weight: 0.8, label: 'Subdividing lots...' },
  buildings: { weight: 0.85, label: 'Creating buildings...' },
  attributes: { weight: 0.95, label: 'Assigning attributes...' },
  complete: { weight: 1.0, label: 'Complete!' },
} as const;

export type GenerationPhase = keyof typeof GENERATION_PHASES;

/**
 * Debug view color theme
 * Matches MapGenerator original (tensor_field_gui.ts:111-133)
 *
 * @see MapGenerator/src/ts/ui/tensor_field_gui.ts
 */
export const DEBUG_THEME = {
  /** Canvas background */
  bgColour: 'black',
  /** Tensor cross glyph color (both major and minor eigenvectors) */
  tensorColour: 'white',
  /** Line width for tensor crosses */
  tensorLineWidth: 1,
  /** Field center point color (both grid and radial) */
  centreColour: 'red',
  /** Size of center point markers in pixels */
  centreSize: 7,
  /** Grid line color between field centers */
  gridLineColour: 'rgba(255,255,255,0.125)',
  /** Grid line width */
  gridLineWidth: 0.5,
} as const;

/**
 * Camera constraints for the Three.js 3D view
 * Polar angle of 0 = top-down, π/2 = horizontal.
 * This limits the camera so the elevation angle never drops below 85°.
 */
export const CAMERA_CONSTRAINTS = {
  /** Minimum elevation in degrees (85° = almost down) */
  MIN_ELEVATION_DEG: 5,
  /** Maximum polar angle in degrees from vertical (5° = almost top-down) */
  MAX_POLAR_DEG: 75,
  /** Minimum orbit distance */
  MIN_DISTANCE: 50,
  /** Maximum orbit distance */
  MAX_DISTANCE: 1500,
} as const;
