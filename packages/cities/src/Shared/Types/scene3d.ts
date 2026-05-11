/**
 * Shared types for 3D scene properties
 *
 * @see PLAN-3D-Refinado.md - Section 1: Architecture
 */

// ============================================================================
// Day/Night Cycle Types
// ============================================================================

/** Day phases based on sun position */
export type DayPhase =
  | 'night'
  | 'astronomical-dawn'
  | 'blue-hour'
  | 'golden-hour'
  | 'morning'
  | 'midday'
  | 'afternoon'
  | 'golden-hour-evening'
  | 'dusk';

/** Atmosphere parameters derived from time of day */
export interface AtmosphereParams {
  /** Current day phase */
  phase: DayPhase;

  // Bruneton sky parameters (Three.js Sky / Preetham model)
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number; // 0–0.1: haze/aerosol density
  mieDirectionalG: number; // 0–1: solar halo concentration (0.6 diffuse → 0.9 sharp)

  // Sun lighting
  sunColor: string;
  sunIntensity: number;
  hemisphereIntensity: number;

  // Hemisphere light colors
  skyColor: string;
  groundColor: string;

  // Post-processing
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  vignetteIntensity: number; // 0.2 (día) → 0.6 (noche)
  toneMappingExposure: number; // 0.5-2, default 1.0
  toneMappingWhitePoint: number; // 1-16, default 4.0

  // Fog
  fogColor: string;
  fogDensity: number;
  fogNear: number;
  fogFar: number;

  // Window emissive (for buildings)
  windowEmissiveColor: string;
  windowEmissiveIntensity: number;
  windowLitFraction: number;
}

/** Window light pattern for procedural building windows */
export interface WindowLightPattern {
  /** 4x10 grid of lit windows per building face */
  litWindows: boolean[][];
  emissiveColor: string;
  emissiveIntensity: number;
}

// ============================================================================
// Scene Coordinate Types
// ============================================================================

/**
 * Canvas 2D coordinates (from map generation)
 * Origin at top-left, Y increases downward
 */
export interface CanvasCoordinate {
  x: number;
  y: number;
}

/**
 * World 3D coordinates (Three.js Y-up)
 * Origin at scene center, Y is height/elevation
 */
export interface WorldCoordinate {
  x: number; // World X (derived from canvas X)
  y: number; // Height/Elevation (derived from type)
  z: number; // World Z (derived from canvas Y, negated)
}

/**
 * Scene bounds in world coordinates
 */
export interface SceneBounds {
  min: { x: number; z: number };
  max: { x: number; z: number };
  center: { x: number; z: number };
  size: { x: number; z: number };
}

// ============================================================================
// Building 3D Types
// ============================================================================

/**
 * Building instance data for InstancedMesh
 */
export interface BuildingInstance {
  id: string;
  position: [number, number, number]; // x, y (base height), z
  scale: [number, number, number]; // width, height, depth
  rotation: number; // Y-axis rotation in radians
  color: string;
  windowPattern?: WindowLightPattern;
}

/**
 * Road ribbon data for 3D rendering
 */
export interface RoadRibbon {
  id: string;
  type: 'main' | 'major' | 'minor';
  polyline: Array<{ x: number; z: number }>;
  width: number;
  elevation: number;
  color: string;
}

// ============================================================================
// Atmosphere Presets (9 key points for interpolation)
// ============================================================================

export interface AtmospherePreset {
  hour: number;
  phase: DayPhase;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  sunColor: string;
  sunIntensity: number;
  hemisphereIntensity: number;
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  vignetteIntensity: number;
  toneMappingExposure: number;
  toneMappingWhitePoint: number;
  fogColor: string;
  fogDensity: number;
  windowEmissiveColor: string;
  windowEmissiveIntensity: number;
  windowLitFraction: number;
}
