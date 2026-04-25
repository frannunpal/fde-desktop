import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import type { CustomThemeColors } from '../../interfaces/ISettingsState';
import type {
  FdeTheme,
  PartialFdeTheme,
  ThemeMode,
  IThemeProvider,
  FdeSkin,
} from '../../interfaces/IThemeProvider';
import { ThemeContext } from './ThemeContext';
import { DEFAULT_FDE_THEME } from './defaultTheme';

export interface ThemeProviderProps {
  children: React.ReactNode;
  initialMode?: ThemeMode;
  /** External mode override - when provided, syncs internal state with this value */
  mode?: ThemeMode;
  theme?: PartialFdeTheme;
  /** Active skin to apply (from SKINS_REGISTRY) */
  skin?: FdeSkin | null;
}

export function ThemeProvider({
  children,
  initialMode = 'light',
  mode: externalMode,
  theme,
  skin,
}: ThemeProviderProps): React.ReactElement {
  const [internalMode, setInternalMode] = useState<ThemeMode>(initialMode);
  const customColorsRef = useRef<CustomThemeColors | null>(null);
  const prevSkinCssVarsRef = useRef<Record<string, string> | null>(null);

  const mode = externalMode ?? internalMode;

  const toggle = useCallback((): void => {
    setInternalMode(current => (current === 'light' ? 'dark' : 'light'));
  }, []);

  const setMode = useCallback((newMode: ThemeMode): void => {
    setInternalMode(newMode);
  }, []);

  const setCustomColors = useCallback((colors: CustomThemeColors | null): void => {
    customColorsRef.current = colors;
  }, []);

  const getTheme = useCallback((): FdeTheme => {
    const baseTheme = DEFAULT_FDE_THEME[mode];
    const custom = customColorsRef.current;

    // Build colors with priority: base < skin < theme.colors < custom
    const skinColors = skin?.colors;
    const themeColors = theme?.colors;
    const customColors = custom;

    const mergedColors = {
      desktop:
        customColors?.desktop ??
        themeColors?.desktop ??
        skinColors?.desktop ??
        baseTheme.colors.desktop,
      taskbar:
        customColors?.taskbar ??
        themeColors?.taskbar ??
        skinColors?.taskbar ??
        baseTheme.colors.taskbar,
      window:
        customColors?.window ??
        themeColors?.window ??
        skinColors?.window ??
        baseTheme.colors.window,
      accent:
        customColors?.accent ??
        themeColors?.accent ??
        skinColors?.accent ??
        baseTheme.colors.accent,
    };

    return {
      mode: theme?.mode ?? baseTheme.mode,
      colors: mergedColors,
      window: {
        ...baseTheme.window,
        ...skin?.window,
        ...theme?.window,
      },
      taskbar: {
        ...baseTheme.taskbar,
        ...skin?.taskbar,
        ...theme?.taskbar,
      },
      desktop: {
        ...baseTheme.desktop,
        ...skin?.desktop,
        ...theme?.desktop,
      },
    };
  }, [mode, theme, skin]);

  // Apply CSS variables from skin
  useEffect(() => {
    const root = document.documentElement;
    const skinCssVars = skin?.cssVars ?? null;
    const prevVars = prevSkinCssVarsRef.current;

    // Clear previous skin CSS vars
    if (prevVars) {
      Object.keys(prevVars).forEach(key => {
        root.style.removeProperty(key);
      });
    }

    // Apply new skin CSS vars
    if (skinCssVars) {
      Object.entries(skinCssVars).forEach(([key, value]) => {
        root.style.setProperty(key, value);
      });
    }

    // Store for next cleanup
    prevSkinCssVarsRef.current = skinCssVars;
  }, [skin]);

  useEffect(() => {
    document.documentElement.style.setProperty('color-scheme', mode);
    document.documentElement.setAttribute('data-mantine-color-scheme', mode);
  }, [mode]);

  const value = useMemo(
    (): IThemeProvider => ({
      getTheme,
      setMode,
      toggle,
      setCustomColors,
    }),
    [getTheme, setMode, toggle, setCustomColors],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
