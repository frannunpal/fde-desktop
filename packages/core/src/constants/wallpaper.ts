import wallpaperJpg from '../assets/wallpaper.jpg';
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
