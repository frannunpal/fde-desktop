import type { Theme, ThemeMode } from '@/Shared/Interfaces/IThemeProvider';
import type { SupportedLanguage } from '@/Infrastructure/i18n';

export interface CustomThemeColors {
  taskbar: string;
  window: string;
  accent: string;
}

export interface ISettingsState {
  // Appearance
  wallpaper: string | null;
  wallpaperModule: string;
  launcherIcon: string;
  font: string;
  downloadedFonts: string[];
  fontSize: number;
  animationDuration: number;
  // Theme
  theme: Theme;
  themeSetManually: boolean;
  customThemeColors: CustomThemeColors | null;
  // Language
  language: SupportedLanguage;

  setWallpaper: (url: string | null) => void;
  setWallpaperModule: (module: string) => void;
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
  setLanguage: (lang: SupportedLanguage) => void;
}
