import type { FdeTheme, ThemeMode, WindowControlStyle } from './IThemeProvider';

export type SupportedLanguage = 'en' | 'es';

export interface CustomThemeColors {
  desktop: string;
  taskbar: string;
  window: string;
  accent: string;
}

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
  /** Override window control style, or null to use skin/default */
  windowControlStyle: WindowControlStyle | null;
  language: SupportedLanguage;
  sound: ISoundSettings;

  setWallpaper: (url: string | null) => void;
  setWallpaperModule: (module: string) => void;
  setWallpaperHasNoise: (hasNoise: boolean) => void;
  setWallpaperNoiseOpacity: (opacity: number) => void;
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
  /** Override window control style, or null to use skin/default */
  setWindowControlStyle: (style: WindowControlStyle | null) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setNotificationSound: (soundId: string) => void;
  setCustomSoundUrl: (url: string | null) => void;
  setSoundVolume: (volume: number) => void;
}
