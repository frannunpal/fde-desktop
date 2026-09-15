/**
 * Settings Store
 *
 * Uses paused-aware storage to control when persistence happens.
 * This prevents rapid updates from flooding localStorage when
 * changing multiple settings in quick succession.
 *
 * ALTERNATIVE: Consider migrating to createPersistedStore factory:
 * ```ts
 * import { createPersistedStore } from './factories/createPersistedStore';
 *
 * const useSettingsStore = createPersistedStore<ISettingsState>({
 *   name: 'fde-desktop:settings',
 *   pausedAware: true,
 *   createState: (set) => ({ ... }),
 * });
 *
 * // Then use: pausePersist('fde-desktop:settings')
 * ```
 *
 * This store is kept as-is because it has additional utilities:
 * - getPersistedThemeMode() for reading theme without full store
 * - pauseSettingsPersist/resumeSettingsPersist helpers
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DefaultThemeProvider } from '../infrastructure/adapters/DefaultThemeProvider';
import {
  DEFAULT_GRADIENT_CSS,
  WALLPAPER_SHADER_DEFAULT,
  WALLPAPER_SHADER_INTENSITY_DEFAULT,
  WALLPAPER_SHADER_SPEED_DEFAULT,
} from '../constants/wallpaper';
import { getSkinById } from '../skins';
import type {
  ISettingsState,
  CustomThemeColors,
  ThemeMode,
  SupportedLanguage,
  WindowControlStyle,
} from '../interfaces';

const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['en', 'es'];
const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

export const getPersistedThemeMode = (): ThemeMode | null => {
  try {
    const newKey = localStorage.getItem('fde-desktop:settings');
    const legacyKey = localStorage.getItem('fran-desktop:settings');
    const stored = newKey ?? legacyKey;
    return (JSON.parse(stored ?? '{}')?.state?.theme?.mode ?? null) as ThemeMode | null;
  } catch {
    return null;
  }
};

const persistedMode = getPersistedThemeMode();

const CONTROL_STYLE_DEFAULT_SKINS: Record<WindowControlStyle, { dark: string; light: string }> = {
  classic: { dark: 'default', light: 'monokai-light' },
  macos: { dark: 'default', light: 'monokai-light' },
  win93: { dark: 'win93-dark', light: 'win93' },
  winxd: { dark: 'winxd-dark', light: 'winxd' },
};

const detectBrowserLanguage = (): SupportedLanguage => {
  if (typeof navigator === 'undefined' || !navigator.language) {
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

const systemMode: ThemeMode =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
const themeProvider = new DefaultThemeProvider(persistedMode ?? systemMode);

let settingsPersistPaused = false;

const pausedAwareStorage = createJSONStorage(() => ({
  getItem: (name: string) => localStorage.getItem(name),
  setItem: (name: string, value: string) => {
    if (settingsPersistPaused) return;
    localStorage.setItem(name, value);
  },
  removeItem: (name: string) => {
    localStorage.removeItem(name);
  },
}));

export function pauseSettingsPersist(): void {
  settingsPersistPaused = true;
}

export function resumeSettingsPersist(): void {
  settingsPersistPaused = false;
  useSettingsStore.setState({});
}

export const useSettingsStore = create<ISettingsState>()(
  persist(
    (set, get) => ({
      wallpaper: DEFAULT_GRADIENT_CSS as string | null,
      wallpaperModule: 'gradient',
      wallpaperHasNoise: true,
      wallpaperNoiseOpacity: 30,
      wallpaperShader: WALLPAPER_SHADER_DEFAULT,
      wallpaperShaderSpeed: WALLPAPER_SHADER_SPEED_DEFAULT,
      wallpaperShaderIntensity: WALLPAPER_SHADER_INTENSITY_DEFAULT,
      launcherIcon: 'FcElectronics',
      font: 'system-ui',
      downloadedFonts: [] as string[],
      fontSize: 14,
      animationDuration: 0.3,
      theme: themeProvider.getTheme(),
      themeSetManually: persistedMode !== null,
      customThemeColors: null as CustomThemeColors | null,
      activeSkinId: null as string | null,
      windowControlStyle: 'classic' as WindowControlStyle,
      language: persistedLanguage,
      sound: {
        enabled: true,
        notificationSound: 'hit',
        customSoundUrl: null,
        volume: 50,
      },
      firstLaunchCompleted: false,
      multiUserEnvironment: (() => {
        try {
          const stored = localStorage.getItem('fde-desktop:settings');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (typeof parsed?.state?.multiUserEnvironment === 'boolean') {
              return parsed.state.multiUserEnvironment;
            }
          }
        } catch {
          // ignore parse errors
        }
        return import.meta.env.VITE_MULTI_USER_ENV === 'true';
      })(),

      setWallpaper: url => set({ wallpaper: url }),
      setWallpaperModule: module => set({ wallpaperModule: module }),
      setWallpaperHasNoise: hasNoise => set({ wallpaperHasNoise: hasNoise }),
      setWallpaperNoiseOpacity: opacity => set({ wallpaperNoiseOpacity: opacity }),
      setWallpaperShader: preset => set({ wallpaperShader: preset }),
      setWallpaperShaderSpeed: speed => set({ wallpaperShaderSpeed: speed }),
      setWallpaperShaderIntensity: intensity => set({ wallpaperShaderIntensity: intensity }),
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
        // Pick the canonical skin for the new mode + current control style
        const currentStyle = get().windowControlStyle;
        const defaults = CONTROL_STYLE_DEFAULT_SKINS[currentStyle];
        const canonicalSkinId = mode === 'light' ? defaults.light : defaults.dark;
        set({
          theme: themeProvider.getTheme(),
          activeSkinId: canonicalSkinId === 'default' ? null : canonicalSkinId,
          themeSetManually: true,
        });
      },
      toggleTheme: () => {
        themeProvider.toggle();
        const newMode = themeProvider.getTheme().mode;
        // When toggling, pick the canonical skin for the new mode + current control style
        const currentStyle = get().windowControlStyle;
        const defaults = CONTROL_STYLE_DEFAULT_SKINS[currentStyle];
        const canonicalSkinId = newMode === 'light' ? defaults.light : defaults.dark;
        const skin = getSkinById(canonicalSkinId);
        if (skin?.mode && skin.mode !== newMode) {
          // canonical skin forces a different mode — keep the toggle mode
          themeProvider.setMode(newMode);
        }
        set({
          theme: themeProvider.getTheme(),
          activeSkinId: canonicalSkinId === 'default' ? null : canonicalSkinId,
          themeSetManually: true,
        });
      },
      setThemeAutomatic: () => set({ themeSetManually: false }),
      applySystemTheme: mode => {
        themeProvider.setMode(mode);
        set({ theme: themeProvider.getTheme() });
      },
      setCustomThemeColors: colors => {
        set({ customThemeColors: colors });
      },
      setActiveSkin: id => {
        const skin = getSkinById(id);
        // Sync theme mode with skin's mode
        if (skin?.mode) {
          themeProvider.setMode(skin.mode);
          set({ activeSkinId: id, theme: themeProvider.getTheme(), themeSetManually: true });
        } else {
          set({ activeSkinId: id });
        }
      },
      setWindowControlStyle: (style: WindowControlStyle) => {
        const currentMode = get().theme.mode;
        const defaults = CONTROL_STYLE_DEFAULT_SKINS[style];
        const canonicalSkinId = currentMode === 'light' ? defaults.light : defaults.dark;
        const skin = getSkinById(canonicalSkinId);
        if (skin?.mode) {
          themeProvider.setMode(skin.mode);
        }
        set({
          windowControlStyle: style,
          activeSkinId: canonicalSkinId === 'default' ? null : canonicalSkinId,
          theme: themeProvider.getTheme(),
          themeSetManually: true,
        });
      },
      setLanguage: lang => set({ language: lang }),
      setSoundEnabled: enabled => set(state => ({ sound: { ...state.sound, enabled } })),
      setNotificationSound: notificationSound =>
        set(state => ({ sound: { ...state.sound, notificationSound } })),
      setCustomSoundUrl: customSoundUrl =>
        set(state => ({ sound: { ...state.sound, customSoundUrl } })),
      setSoundVolume: volume => set(state => ({ sound: { ...state.sound, volume } })),
      setFirstLaunchCompleted: () => set({ firstLaunchCompleted: true }),
      setMultiUserEnvironment: enabled => set({ multiUserEnvironment: enabled }),
    }),
    {
      name: 'fde-desktop:settings',
      storage: pausedAwareStorage,
    },
  ),
);
