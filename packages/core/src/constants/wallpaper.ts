import wallpaperJpg from '../assets/wallpaper.jpg';
import type { WallpaperShaderPreset } from '../interfaces/ISettingsState';
import { buildGradientCSS } from '../utils/gradient';
import { findDefaultPreset } from '../components/Shared/GradientPicker/gradientPresets';

export const DEFAULT_WALLPAPER_URL: string = wallpaperJpg as string;

export const NOISE_WIDTH = 128;
export const NOISE_HEIGHT = 128;

export const NOISE_OPACITY_DEFAULT = 30;
export const NOISE_OPACITY_MIN = 5;
export const NOISE_OPACITY_MAX = 80;
export const NOISE_OPACITY_STEP = 5;

const defaultPreset = findDefaultPreset()?.config;
const defaultGradientConfig = defaultPreset
  ? { ...defaultPreset, addNoise: true, noiseOpacity: NOISE_OPACITY_DEFAULT }
  : {
      type: 'linear' as const,
      angle: 135,
      colors: [
        { color: '#667eea', position: 0 },
        { color: '#764ba2', position: 100 },
      ],
      addNoise: true,
      noiseOpacity: NOISE_OPACITY_DEFAULT,
    };

export const DEFAULT_GRADIENT_CSS: string = buildGradientCSS(defaultGradientConfig);

/** Presets available for the live ('webgl') wallpaper module, in display order. */
export const WALLPAPER_SHADER_PRESETS: readonly WallpaperShaderPreset[] = [
  'plasma',
  'aurora',
  'waves',
];
export const WALLPAPER_SHADER_DEFAULT: WallpaperShaderPreset = 'plasma';

export const WALLPAPER_SHADER_SPEED_DEFAULT = 1;
export const WALLPAPER_SHADER_SPEED_MIN = 0.1;
export const WALLPAPER_SHADER_SPEED_MAX = 3;
export const WALLPAPER_SHADER_SPEED_STEP = 0.1;

export const WALLPAPER_SHADER_INTENSITY_DEFAULT = 1;
export const WALLPAPER_SHADER_INTENSITY_MIN = 0.2;
export const WALLPAPER_SHADER_INTENSITY_MAX = 2;
export const WALLPAPER_SHADER_INTENSITY_STEP = 0.05;

/** Upper bound for the device pixel ratio used by the live wallpaper (fill-rate guard). */
export const WALLPAPER_MAX_PIXEL_RATIO = 1.5;
