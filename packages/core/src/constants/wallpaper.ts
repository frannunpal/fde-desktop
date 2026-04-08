import wallpaperJpg from '../assets/wallpaper.jpg';
import { buildGradientCSS } from '../utils/gradient';
import { SUNSET_CONFIG } from '../components/Shared/GradientPicker/gradientPresets';

export const DEFAULT_WALLPAPER_URL: string = wallpaperJpg as string;

export const DEFAULT_GRADIENT_CSS: string = buildGradientCSS(SUNSET_CONFIG);
