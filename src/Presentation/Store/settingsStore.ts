import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DefaultThemeProvider } from '@infrastructure/Adapters/DefaultThemeProvider';
import type { ISettingsState, CustomThemeColors } from '@/Shared/Interfaces/ISettingsState';
import type { ThemeMode } from '@/Shared/Interfaces/IThemeProvider';
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  type SupportedLanguage,
} from '@/Infrastructure/i18n';

const persistedMode = (() => {
  try {
    // Try new key first, fall back to legacy key for backwards compatibility
    const newKey = localStorage.getItem('fde-desktop:settings');
    const legacyKey = localStorage.getItem('fran-desktop:settings');
    const stored = newKey ?? legacyKey;
    return (JSON.parse(stored ?? '{}')?.state?.theme?.mode ?? null) as ThemeMode | null;
  } catch {
    return null;
  }
})();

const detectBrowserLanguage = (): SupportedLanguage => {
  // Safe for SSR/Node environments where navigator doesn't exist
  if (typeof navigator === 'undefined') {
    return DEFAULT_LANGUAGE;
  }
  const browserLang = navigator.language.split('-')[0];
  if (SUPPORTED_LANGUAGES.includes(browserLang as SupportedLanguage)) {
    return browserLang as SupportedLanguage;
  }
  return DEFAULT_LANGUAGE;
};

const persistedLanguage = (() => {
  try {
    // Try new key first, fall back to legacy key for backwards compatibility
    const newKey = localStorage.getItem('fde-desktop:settings');
    const legacyKey = localStorage.getItem('fran-desktop:settings');
    const storedState = JSON.parse(newKey ?? legacyKey ?? '{}')?.state?.language;
    if (storedState && SUPPORTED_LANGUAGES.includes(storedState)) {
      return storedState as SupportedLanguage;
    }
    return detectBrowserLanguage();
  } catch {
    return detectBrowserLanguage();
  }
})();

const themeProvider = new DefaultThemeProvider(persistedMode ?? 'light');

export const useSettingsStore = create<ISettingsState>()(
  persist(
    set => ({
      wallpaper: null as string | null,
      wallpaperModule: 'default',
      launcherIcon: 'FcElectronics',
      font: 'system-ui',
      downloadedFonts: [] as string[],
      fontSize: 14,
      animationDuration: 0.3,
      theme: themeProvider.getTheme(),
      themeSetManually: persistedMode !== null,
      customThemeColors: null as CustomThemeColors | null,
      language: persistedLanguage,

      setWallpaper: url => set({ wallpaper: url }),
      setWallpaperModule: module => set({ wallpaperModule: module }),
      setLauncherIcon: icon => set({ launcherIcon: icon }),
      setFont: font => set({ font }),
      markFontDownloaded: fontName =>
        set(state => ({
          downloadedFonts: state.downloadedFonts.includes(fontName)
            ? state.downloadedFonts
            : [...state.downloadedFonts, fontName],
        })),
      setFontSize: size => set({ fontSize: size }),
      setAnimationDuration: duration => set({ animationDuration: duration }),
      setThemeMode: mode => {
        themeProvider.setMode(mode);
        set({ theme: themeProvider.getTheme(), themeSetManually: true });
      },
      toggleTheme: () => {
        themeProvider.toggle();
        set({ theme: themeProvider.getTheme(), themeSetManually: true });
      },
      setThemeAutomatic: () => set({ themeSetManually: false }),
      applySystemTheme: mode => {
        themeProvider.setMode(mode);
        set({ theme: themeProvider.getTheme() });
      },
      setCustomThemeColors: colors => {
        if (colors === null) {
          themeProvider.clearCustomColors();
        } else {
          themeProvider.setCustomColors({
            taskbar: colors.taskbar,
            window: colors.window,
            accent: colors.accent,
          });
        }
        set({ customThemeColors: colors, theme: themeProvider.getTheme() });
      },
      setLanguage: lang => set({ language: lang }),
    }),
    {
      name: 'fde-desktop:settings',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
