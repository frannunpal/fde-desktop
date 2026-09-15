import type { FdeTheme, ThemeMode, WindowControlStyle } from './IThemeProvider';

export type SupportedLanguage = 'en' | 'es';

export interface CustomThemeColors {
  desktop: string;
  taskbar: string;
  window: string;
  accent: string;
}

/** Shader presets available for the live ('webgl') wallpaper module. */
export type WallpaperShaderPreset = 'plasma' | 'aurora' | 'waves';

export interface ISoundSettings {
  enabled: boolean;
  notificationSound: string;
  customSoundUrl: string | null;
  volume: number;
}

export interface ISettingsState {
  wallpaper: string | null;
  wallpaperModule: string;
  wallpaperHasNoise: boolean;
  wallpaperNoiseOpacity: number;
  /** Shader preset used by the live ('webgl') wallpaper module */
  wallpaperShader: WallpaperShaderPreset;
  /** Animation speed multiplier for the live wallpaper shader */
  wallpaperShaderSpeed: number;
  /** Brightness multiplier (intensity) for the live wallpaper shader */
  wallpaperShaderIntensity: number;
  launcherIcon: string;
  font: string;
  downloadedFonts: string[];
  fontSize: number;
  animationDuration: number;
  theme: FdeTheme;
  themeSetManually: boolean;
  customThemeColors: CustomThemeColors | null;
  /** Currently active skin ID, or null for no skin (use base theme) */
  activeSkinId: string | null;
  /** Active window control style */
  windowControlStyle: WindowControlStyle;
  language: SupportedLanguage;
  sound: ISoundSettings;
  /** Whether the welcome app has been shown on first launch */
  firstLaunchCompleted: boolean;
  /** If false (default), auto-login with a virtual default user — no login screen. If true, show multi-user login. */
  multiUserEnvironment: boolean;

  setWallpaper: (url: string | null) => void;
  setWallpaperModule: (module: string) => void;
  setWallpaperHasNoise: (hasNoise: boolean) => void;
  setWallpaperNoiseOpacity: (opacity: number) => void;
  setWallpaperShader: (preset: WallpaperShaderPreset) => void;
  setWallpaperShaderSpeed: (speed: number) => void;
  setWallpaperShaderIntensity: (intensity: number) => void;
  setLauncherIcon: (icon: string) => void;
  setFont: (font: string) => void;
  markFontDownloaded: (fontName: string) => void;
  setFontSize: (size: number) => void;
  setAnimationDuration: (duration: number) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setThemeAutomatic: () => void;
  applySystemTheme: (mode: ThemeMode) => void;
  setCustomThemeColors: (colors: CustomThemeColors | null) => void;
  /** Set the active skin by ID, or null to disable skin */
  setActiveSkin: (id: string | null) => void;
  /** Set the window control style */
  setWindowControlStyle: (style: WindowControlStyle) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setNotificationSound: (soundId: string) => void;
  setCustomSoundUrl: (url: string | null) => void;
  setSoundVolume: (volume: number) => void;
  /** Mark the first-launch welcome experience as completed */
  setFirstLaunchCompleted: () => void;
  /** Toggle multi-user environment (show login screen) */
  setMultiUserEnvironment: (enabled: boolean) => void;
}
