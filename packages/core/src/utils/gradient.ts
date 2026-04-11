import {
  DEFAULT_WALLPAPER_URL,
  DEFAULT_GRADIENT_CSS,
  NOISE_WIDTH,
  NOISE_HEIGHT,
} from '../constants/wallpaper';
import { createNoiseDataUrl } from './createNoise';

export function buildGradientCSS(config: GradientConfig): string {
  const { type, colors, angle, radialShape, addNoise } = config;

  const sortedColors = [...colors].sort((a, b) => a.position - b.position);

  if (sortedColors.length < 2) {
    throw new Error('Gradient must have at least 2 colors');
  }

  const colorStops = sortedColors.map(c => `${c.color} ${c.position}%`).join(', ');

  let gradientCSS: string;
  switch (type) {
    case 'linear':
      gradientCSS = `linear-gradient(${angle ?? 0}deg, ${colorStops})`;
      break;
    case 'radial':
      gradientCSS = `radial-gradient(${radialShape ?? 'circle'}, ${colorStops})`;
      break;
    case 'conic':
      gradientCSS = `conic-gradient(${colorStops})`;
      break;
  }

  if (addNoise) {
    try {
      const noiseDataUrl = createNoiseDataUrl(NOISE_WIDTH, NOISE_HEIGHT);
      if (noiseDataUrl) {
        gradientCSS += ', url(' + noiseDataUrl.replace(/"/g, '') + ')';
      }
    } catch {
      // Ignore noise generation errors in non-browser environments
    }
  }

  return gradientCSS;
}

export function isCSSGradient(value: string): boolean {
  return (
    value.startsWith('linear-gradient') ||
    value.startsWith('radial-gradient') ||
    value.startsWith('conic-gradient')
  );
}

export type GradientType = 'linear' | 'radial' | 'conic';

export interface GradientColor {
  color: string;
  position: number;
}

export interface GradientConfig {
  type: GradientType;
  colors: GradientColor[];
  angle?: number;
  radialShape?: 'circle' | 'ellipse';
  addNoise?: boolean;
  noiseOpacity?: number;
  isDefault?: boolean;
}

export interface GradientPreset {
  name: string;
  config: GradientConfig;
}

function extractGradientContent(css: string): { content: string; hasNoise: boolean } {
  const hasNoise = css.includes(', url(');

  let content: string;

  if (hasNoise) {
    const urlStart = css.indexOf(', url(');
    content = css.slice(0, urlStart);
    content = content.slice(content.indexOf('(') + 1);
  } else {
    const openParen = css.indexOf('(');
    const closeParen = css.lastIndexOf(')');
    content = css.slice(openParen + 1, closeParen);
  }

  return { content, hasNoise };
}

function parseLinearGradientContent(
  content: string,
): { angle: number; colors: GradientColor[] } | null {
  const degIndex = content.indexOf('deg,');
  if (degIndex === -1) return null;

  const angleStr = content.slice(0, degIndex).trim();
  const angle = parseInt(angleStr, 10);
  if (isNaN(angle)) return null;

  const colorsStr = content.slice(degIndex + 4);
  const colors = parseColorStops(colorsStr);

  return { angle, colors };
}

function parseRadialGradientContent(content: string): { colors: GradientColor[] } | null {
  const firstComma = content.indexOf(',');
  if (firstComma === -1) return null;

  const colorsStr = content.slice(firstComma + 1);
  const colors = parseColorStops(colorsStr);

  return { colors };
}

function parseConicGradientContent(content: string): { colors: GradientColor[] } | null {
  const colors = parseColorStops(content);
  return { colors };
}

function parseNoiseOpacity(css: string): number {
  const match = css.match(/--noise-opacity:\s*(\d+)/);
  return match ? parseInt(match[1], 10) : 30;
}

export function parseGradientCSS(css: string): GradientConfig | null {
  const hasNoise = css.includes(', url(');
  const noiseOpacity = parseNoiseOpacity(css);

  const parsers: Record<
    string,
    (content: string) => { angle?: number; colors: GradientColor[] } | null
  > = {
    'linear-gradient': c => {
      const p = parseLinearGradientContent(c);
      return p ? { angle: p.angle, colors: p.colors } : null;
    },
    'radial-gradient': c => {
      const p = parseRadialGradientContent(c);
      return p ? { colors: p.colors } : null;
    },
    'conic-gradient': c => {
      const p = parseConicGradientContent(c);
      return p ? { colors: p.colors } : null;
    },
  };

  for (const [prefix, parser] of Object.entries(parsers)) {
    if (css.startsWith(prefix)) {
      const { content } = extractGradientContent(css);
      const parsed = parser(content);
      if (!parsed) return null;

      return {
        type: prefix.replace('-gradient', '') as GradientType,
        ...parsed,
        addNoise: hasNoise,
        noiseOpacity,
      };
    }
  }

  return null;
}

function parseColorStops(stopsStr: string): GradientColor[] {
  return stopsStr
    .split(',')
    .map(stop => {
      const trimmed = stop.trim();
      if (trimmed.startsWith('url(')) {
        return null;
      }
      const parts = trimmed.split(/\s+/);
      const color = parts[0];
      const position = parseInt(parts[1] || '0', 10);
      return { color, position };
    })
    .filter((c): c is GradientColor => c !== null && c.color.length > 0);
}

export function validateGradientConfig(config: GradientConfig): boolean {
  if (config.colors.length < 2 || config.colors.length > 5) {
    return false;
  }

  const sorted = [...config.colors].sort((a, b) => a.position - b.position);

  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].position < 0 || sorted[i].position > 100) {
      return false;
    }
    if (i > 0 && sorted[i].position < sorted[i - 1].position) {
      return false;
    }
  }

  return true;
}

export function getWallpaperBackgroundStyle(
  wallpaper: string | undefined,
  wallpaperModule: string,
): string {
  if (!wallpaper) {
    if (wallpaperModule === 'gradient') {
      return DEFAULT_GRADIENT_CSS;
    }
    return `url(${DEFAULT_WALLPAPER_URL})`;
  }

  switch (wallpaperModule) {
    case 'gradient':
      return wallpaper;
    case 'default':
    default:
      return `url(${wallpaper})`;
  }
}
