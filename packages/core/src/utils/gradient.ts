import { DEFAULT_WALLPAPER_URL, DEFAULT_GRADIENT_CSS } from '../constants/wallpaper';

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
}

export interface GradientPreset {
  name: string;
  config: GradientConfig;
}

export function buildGradientCSS(config: GradientConfig): string {
  const { type, colors, angle, radialShape } = config;

  const sortedColors = [...colors].sort((a, b) => a.position - b.position);

  if (sortedColors.length < 2) {
    throw new Error('Gradient must have at least 2 colors');
  }

  const colorStops = sortedColors.map(c => `${c.color} ${c.position}%`).join(', ');

  switch (type) {
    case 'linear':
      return `linear-gradient(${angle ?? 0}deg, ${colorStops})`;
    case 'radial':
      return `radial-gradient(${radialShape ?? 'circle'}, ${colorStops})`;
    case 'conic':
      return `conic-gradient(${colorStops})`;
  }
}

export function parseGradientCSS(css: string): GradientConfig | null {
  const linearRegex = /^linear-gradient\((\d+)deg,\s*(.+)\)$/;
  const radialRegex = /^radial-gradient\((?:circle|ellipse)?,\s*(.+)\)$/;
  const conicRegex = /^conic-gradient\((.+)\)$/;

  const linearMatch = css.match(linearRegex);
  if (linearMatch) {
    const angle = parseInt(linearMatch[1], 10);
    const colorsStr = linearMatch[2];
    const colors = parseColorStops(colorsStr);

    return { type: 'linear', angle, colors };
  }

  const radialMatch = css.match(radialRegex);
  if (radialMatch) {
    const colorsStr = radialMatch[1];
    const colors = parseColorStops(colorsStr);

    return { type: 'radial', colors };
  }

  const conicMatch = css.match(conicRegex);
  if (conicMatch) {
    const colorsStr = conicMatch[1];
    const colors = parseColorStops(colorsStr);

    return { type: 'conic', colors };
  }

  return null;
}

function parseColorStops(stopsStr: string): GradientColor[] {
  return stopsStr.split(',').map(stop => {
    const trimmed = stop.trim();
    const parts = trimmed.split(/\s+/);
    const color = parts[0];
    const position = parseInt(parts[1] || '0', 10);
    return { color, position };
  });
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
