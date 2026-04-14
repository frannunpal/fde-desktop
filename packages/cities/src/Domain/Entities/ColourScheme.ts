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
    bgColour: 'rgb(236,229,219)',
    seaColour: '#a9d9fe',
    grassColour: '#c5e8c5',
    minorRoadColour: '#F8F8F8',
    minorRoadOutline: '#020202',
    mainRoadColour: '#FAFA7A',
    mainRoadOutline: '#282828',
    buildingStroke: '#282828',
  },

  apple: {
    id: 'apple',
    name: 'Apple Maps',
    bgColour: 'rgb(248,245,238)',
    buildingColour: 'rgb(239,236,229)',
    buildingStroke: 'rgb(235,234,224)',
    seaColour: 'rgb(184,224,243)',
    grassColour: 'rgb(224,237,205)',
    minorRoadColour: 'rgb(255,255,255)',
    minorRoadOutline: 'rgb(215,208,198)',
    majorRoadColour: 'rgb(252,252,224)',
    majorRoadOutline: 'rgb(240,210,152)',
    mainRoadColour: 'rgb(250,224,98)',
    mainRoadOutline: 'rgb(238,199,132)',
    zoomBuildings: true,
    outlineSize: 2,
  },

  appleDark: {
    id: 'appleDark',
    name: 'Apple Maps Dark',
    bgColour: 'rgb(43,45,47)',
    buildingColour: 'rgb(52,54,56)',
    buildingStroke: 'rgb(47,49,51)',
    seaColour: 'rgb(55,68,100)',
    grassColour: 'rgb(40,56,56)',
    minorRoadColour: 'rgb(65,68,71)',
    minorRoadOutline: 'rgb(43,45,47)',
    majorRoadColour: 'rgb(78,81,84)',
    majorRoadOutline: 'rgb(43,45,47)',
    mainRoadColour: 'rgb(149,108,62)',
    mainRoadOutline: 'rgb(51,51,51)',
    zoomBuildings: true,
    outlineSize: 1,
  },

  assassin: {
    id: 'assassin',
    name: 'Assassin',
    bgColour: 'rgb(77,96,89)',
    buildingStroke: 'rgb(72,91,84)',
    seaColour: 'rgb(36,40,43)',
    minorRoadColour: 'rgb(127,141,137)',
    mainRoadColour: 'rgb(149,161,157)',
    mainRoadOutline: 'rgb(149,161,157)',
  },

  drawn: {
    id: 'drawn',
    name: 'Drawn',
    bgColour: 'rgb(242,236,222)',
    seaColour: '#dbd2bd',
    minorRoadColour: '#666666',
    majorRoadColour: '#444444',
    mainRoadColour: '#222222',
    buildingStroke: '#333333',
    buildingColour: 'rgb(242,236,222)',
  },

  drawn2: {
    id: 'drawn2',
    name: 'Drawn 2',
    bgColour: 'white',
    seaColour: '#c2c5bf',
    minorRoadColour: '#666666',
    majorRoadColour: '#444444',
    mainRoadColour: '#222222',
    buildingStroke: '#333333',
    buildingColour: 'rgb(242,236,222)',
  },

  google: {
    id: 'google',
    name: 'Google Maps',
    bgColour: 'rgb(236,236,236)',
    bgColourIn: 'rgb(248,249,250)',
    buildingColour: 'rgb(240,240,240)',
    buildingSideColour: 'rgb(200,200,200)',
    buildingStroke: 'rgb(220,220,220)',
    seaColour: 'rgb(166,213,249)',
    grassColour: 'rgb(198,232,198)',
    minorRoadColour: 'rgb(255,255,255)',
    minorRoadOutline: 'rgb(193,197,214)',
    mainRoadColour: 'rgb(255,242,175)',
    mainRoadOutline: 'rgb(246,207,101)',
    zoomBuildings: true,
    buildingModels: true,
    outlineSize: 2,
  },

  googleNoZoom: {
    id: 'googleNoZoom',
    name: 'Google Maps (No Zoom)',
    bgColour: 'rgb(236,236,236)',
    bgColourIn: 'rgb(248,249,250)',
    buildingColour: 'rgb(240,240,240)',
    buildingSideColour: 'rgb(200,200,200)',
    buildingStroke: 'rgb(220,220,220)',
    seaColour: 'rgb(166,213,249)',
    grassColour: 'rgb(198,232,198)',
    minorRoadColour: 'rgb(255,255,255)',
    minorRoadOutline: 'rgb(193,197,214)',
    mainRoadColour: 'rgb(255,242,175)',
    mainRoadOutline: 'rgb(246,207,101)',
    zoomBuildings: false,
    buildingModels: true,
    outlineSize: 2,
  },

  heightmap: {
    id: 'heightmap',
    name: 'Heightmap',
    bgColour: 'rgb(30,30,30)',
    seaColour: 'rgb(20,20,20)',
    minorRoadColour: 'rgb(28,28,28)',
    zoomBuildings: false,
    buildingModels: true,
  },

  paper: {
    id: 'paper',
    name: 'Paper',
    bgColour: 'white',
    seaColour: 'rgb(233,240,255)',
    grassColour: 'rgb(197,232,197)',
    minorRoadColour: 'white',
    minorRoadOutline: 'rgb(222,223,227)',
    outlineSize: 2,
  },

  subtleGrey: {
    id: 'subtleGrey',
    name: 'Subtle Grey',
    bgColour: 'rgb(247,247,247)',
    buildingColour: 'rgb(251,251,251)',
    buildingStroke: 'rgb(243,243,243)',
    seaColour: 'rgb(162,162,157)',
    grassColour: 'rgb(239,239,239)',
    minorRoadOutline: 'white',
    minorRoadColour: 'rgb(212,212,212)',
    mainRoadOutline: 'rgb(208,208,208)',
    mainRoadColour: 'rgb(208,208,208)',
    frameTextColour: 'rgb(162,162,157)',
  },

  ultraLight: {
    id: 'ultraLight',
    name: 'Ultra Light',
    bgColour: 'rgb(247,247,247)',
    seaColour: 'rgb(237,237,237)',
    buildingStroke: 'rgb(238,238,238)',
    grassColour: 'rgb(229,229,229)',
    minorRoadColour: 'white',
  },

  wy: {
    id: 'wy',
    name: 'Wy',
    bgColour: 'white',
    seaColour: 'rgb(200,215,212)',
    buildingStroke: 'rgb(238,238,238)',
    minorRoadOutline: 'rgb(190,190,190)',
    minorRoadColour: 'rgb(238,238,238)',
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
