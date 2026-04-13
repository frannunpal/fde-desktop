/**
 * ColourScheme - Color schemes for map rendering
 *
 * Each scheme defines colors for all visual elements.
 * Optional fields cascade to defaults.
 *
 * @see MapGenerator/src/ts/ui/style.ts - ColourScheme interface
 */

/**
 * Color scheme configuration for map rendering
 */
export interface ColourScheme {
  /** Unique identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Background color (outside sea/land) */
  bgColour: string;
  /** Background color when zoomed in */
  bgColourIn?: string;
  /** Building fill color */
  buildingColour?: string;
  /** Building side color (for pseudo-3D) */
  buildingSideColour?: string;
  /** Building outline color */
  buildingStroke?: string;
  /** Sea/water color */
  seaColour: string;
  /** Parks/grass color */
  grassColour?: string;
  /** Minor road color */
  minorRoadColour: string;
  /** Minor road outline color */
  minorRoadOutline?: string;
  /** Major road color */
  majorRoadColour?: string;
  /** Major road outline color */
  majorRoadOutline?: string;
  /** Main road color */
  mainRoadColour?: string;
  /** Main road outline color */
  mainRoadOutline?: string;
  /** Road outline thickness multiplier */
  outlineSize?: number;
  /** Minor road width in pixels */
  minorWidth?: number;
  /** Major road width in pixels */
  majorWidth?: number;
  /** Main road width in pixels */
  mainWidth?: number;
  /** Enable pseudo-3D buildings at high zoom */
  zoomBuildings?: boolean;
  /** Show building 3D models */
  buildingModels?: boolean;
  /** Frame/background color for export */
  frameColour?: string;
  /** Frame text color */
  frameTextColour?: string;
}

/**
 * Predefined color schemes
 *
 * Ported from MapGenerator original schemes
 */
export const COLOUR_SCHEMES: Record<string, ColourScheme> = {
  default: {
    id: 'default',
    name: 'Default',
    bgColour: '#ffffff',
    seaColour: '#c4dafc',
    minorRoadColour: '#aaaaaa',
    majorRoadColour: '#888888',
    mainRoadColour: '#666666',
    buildingColour: '#e0e0e0', // Light grey - visible on white background
    buildingStroke: '#aaaaaa', // Medium grey outline
  },

  apple: {
    id: 'apple',
    name: 'Apple Maps',
    bgColour: '#f4efeb',
    seaColour: '#a7c4d2',
    minorRoadColour: '#ffffff',
    majorRoadColour: '#f5d656',
    mainRoadColour: '#f5d656',
    grassColour: '#c7e5b4',
  },

  appleDark: {
    id: 'appleDark',
    name: 'Apple Maps Dark',
    bgColour: '#1a1a2e',
    bgColourIn: '#16213e',
    seaColour: '#0f3460',
    minorRoadColour: '#4a4a6a',
    majorRoadColour: '#6a6a8a',
    mainRoadColour: '#8a8aaa',
    buildingColour: '#2a2a4a',
    grassColour: '#1a3a1a',
  },

  assassin: {
    id: 'assassin',
    name: 'Assassin',
    bgColour: '#3d3d3d',
    buildingColour: '#5c5c5c',
    seaColour: '#2a2a2a',
    minorRoadColour: '#8a8a8a',
    grassColour: '#2d3d2d',
  },

  drawn: {
    id: 'drawn',
    name: 'Drawn',
    bgColour: '#fefcd7',
    buildingColour: '#fefcd7',
    seaColour: '#fefcd7',
    minorRoadColour: '#3a3a3a',
    grassColour: '#fefcd7',
    buildingStroke: '#3a3a3a',
  },

  drawn2: {
    id: 'drawn2',
    name: 'Drawn 2',
    bgColour: '#fefcd7',
    buildingColour: '#ffffff',
    seaColour: '#c1d2ea',
    minorRoadColour: '#3a3a3a',
    grassColour: '#dce8c4',
    buildingStroke: '#000000',
  },

  google: {
    id: 'google',
    name: 'Google Maps',
    bgColour: '#e8e4e0',
    seaColour: '#a4c6de',
    minorRoadColour: '#ffffff',
    majorRoadColour: '#f3b056',
    mainRoadColour: '#fcfdfc',
    grassColour: '#c6d8b6',
  },

  googleNoZoom: {
    id: 'googleNoZoom',
    name: 'Google Maps (No Zoom)',
    bgColour: '#e8e4e0',
    seaColour: '#a4c6de',
    minorRoadColour: '#ffffff',
    majorRoadColour: '#f3b056',
    mainRoadColour: '#fcfdfc',
    grassColour: '#c6d8b6',
    zoomBuildings: false,
  },

  heightmap: {
    id: 'heightmap',
    name: 'Heightmap',
    bgColour: '#000000',
    seaColour: '#000000',
    minorRoadColour: '#000000',
    majorRoadColour: '#000000',
    mainRoadColour: '#000000',
    buildingColour: '#ffffff',
    grassColour: '#404040',
  },

  paper: {
    id: 'paper',
    name: 'Paper',
    bgColour: '#fff9e8',
    buildingColour: '#fff9e8',
    seaColour: '#ebf4fa',
    minorRoadColour: '#4a4a4a',
    majorRoadColour: '#4a4a4a',
    mainRoadColour: '#4a4a4a',
    grassColour: '#ebfaeb',
    buildingStroke: '#4a4a4a',
  },

  subtleGrey: {
    id: 'subtleGrey',
    name: 'Subtle Grey',
    bgColour: '#e5e5e5',
    seaColour: '#d0d0d0',
    minorRoadColour: '#ffffff',
    majorRoadColour: '#f5f5f5',
    mainRoadColour: '#f0f0f0',
    buildingColour: '#ebebeb',
    grassColour: '#e0e0e0',
  },

  ultraLight: {
    id: 'ultraLight',
    name: 'Ultra Light',
    bgColour: '#fafafa',
    seaColour: '#f5f5f5',
    minorRoadColour: '#eeeeee',
    majorRoadColour: '#e0e0e0',
    mainRoadColour: '#d5d5d5',
    buildingColour: '#ffffff',
    grassColour: '#f0f0f0',
  },

  wy: {
    id: 'wy',
    name: 'Wy',
    bgColour: '#fdfbf2',
    buildingColour: '#eef0ed',
    seaColour: '#c1d2ea',
    minorRoadColour: '#e8e8e8',
    majorRoadColour: '#e0e0e0',
    mainRoadColour: '#f5f5f5',
    grassColour: '#e6edd6',
    buildingStroke: '#eef0ed',
  },
};

/**
 * Default color scheme values
 */
const DEFAULTS: Omit<ColourScheme, 'id' | 'name' | 'bgColour' | 'seaColour' | 'minorRoadColour'> = {
  bgColourIn: undefined,
  buildingColour: undefined, // Will cascade to bgColour
  buildingSideColour: undefined, // Will be computed
  buildingStroke: undefined, // Will cascade to buildingColour
  grassColour: undefined, // Will cascade to bgColour
  minorRoadOutline: undefined, // Will cascade to minorRoadColour
  majorRoadColour: undefined, // Will cascade to minorRoadColour
  majorRoadOutline: undefined, // Will cascade to minorRoadOutline
  mainRoadColour: undefined, // Will cascade to majorRoadColour
  mainRoadOutline: undefined, // Will cascade to majorRoadOutline
  outlineSize: 1,
  minorWidth: 2,
  majorWidth: 4,
  mainWidth: 5,
  zoomBuildings: false,
  buildingModels: false,
  frameColour: undefined, // Will cascade to bgColour
  frameTextColour: undefined, // Will cascade to minorRoadOutline
};

/**
 * Get a color scheme with all defaults applied
 *
 * Applies cascade: bgColourIn -> bgColour, buildingColour -> bgColour,
 * grassColour -> bgColour, etc.
 */
export function getColourScheme(id: string): ColourScheme {
  const scheme = COLOUR_SCHEMES[id] || COLOUR_SCHEMES.default;
  return applyDefaults(scheme);
}

/**
 * Apply default values to a color scheme
 */
export function applyDefaults(scheme: ColourScheme): ColourScheme {
  const result = { ...DEFAULTS, ...scheme };

  // Cascade defaults
  result.bgColourIn = result.bgColourIn ?? result.bgColour;
  // Building color: if not set, darken bgColour slightly to make buildings visible
  result.buildingColour = result.buildingColour ?? darkenColor(result.bgColour, 25);
  result.grassColour = result.grassColour ?? result.bgColour;
  result.minorRoadOutline = result.minorRoadOutline ?? result.minorRoadColour;
  result.majorRoadColour = result.majorRoadColour ?? result.minorRoadColour;
  result.majorRoadOutline = result.majorRoadOutline ?? result.minorRoadOutline;
  result.mainRoadColour = result.mainRoadColour ?? result.majorRoadColour;
  result.mainRoadOutline = result.mainRoadOutline ?? result.majorRoadOutline;
  // Building stroke: if not set, use a darker version of buildingColour for outline
  result.buildingStroke = result.buildingStroke ?? darkenColor(result.buildingColour, 30);
  result.frameColour = result.frameColour ?? result.bgColour;
  result.frameTextColour = result.frameTextColour ?? result.minorRoadOutline;

  // Compute buildingSideColour if not set (darker version of buildingColour)
  if (!result.buildingSideColour && result.buildingColour) {
    result.buildingSideColour = darkenColor(result.buildingColour, 40);
  }

  return result;
}

/**
 * Darken a CSS color by a given amount
 * Uses THREE.Color for parsing
 */
import { Color } from 'three';

function darkenColor(cssColor: string, amount: number): string {
  try {
    const color = new Color(cssColor);
    color.r = Math.max(0, color.r - amount / 255);
    color.g = Math.max(0, color.g - amount / 255);
    color.b = Math.max(0, color.b - amount / 255);
    return `rgb(${Math.round(color.r * 255)},${Math.round(color.g * 255)},${Math.round(color.b * 255)})`;
  } catch {
    return cssColor;
  }
}

/**
 * Get all scheme IDs
 */
export function getSchemeIds(): string[] {
  return Object.keys(COLOUR_SCHEMES);
}
