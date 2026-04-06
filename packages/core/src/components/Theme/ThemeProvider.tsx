import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import type { CustomThemeColors } from '../../interfaces/ISettingsState';
import type {
  FdeTheme,
  PartialFdeTheme,
  ThemeMode,
  IThemeProvider,
} from '../../interfaces/IThemeProvider';
import { ThemeContext } from './ThemeContext';
import { DEFAULT_FDE_THEME } from './defaultTheme';

export interface ThemeProviderProps {
  children: React.ReactNode;
  initialMode?: ThemeMode;
  /** External mode override - when provided, syncs internal state with this value */
  mode?: ThemeMode;
  theme?: PartialFdeTheme;
}

export function ThemeProvider({
  children,
  initialMode = 'light',
  mode: externalMode,
  theme,
}: ThemeProviderProps): React.ReactElement {
  const [mode, setMode] = useState<ThemeMode>(externalMode ?? initialMode);
  const customColorsRef = useRef<CustomThemeColors | null>(null);

  // Sync with external mode when it changes (e.g., from settingsStore)
  useEffect(() => {
    if (externalMode !== undefined && externalMode !== mode) {
      setMode(externalMode);
    }
  }, [externalMode, mode]);

  const toggle = useCallback((): void => {
    setMode(current => (current === 'light' ? 'dark' : 'light'));
  }, []);

  const setCustomColors = useCallback((colors: CustomThemeColors | null): void => {
    customColorsRef.current = colors;
  }, []);

  const getTheme = useCallback((): FdeTheme => {
    const baseTheme = DEFAULT_FDE_THEME[mode];
    const custom = customColorsRef.current;

    if (custom) {
      return {
        ...baseTheme,
        colors: {
          desktop: theme?.colors?.desktop ?? baseTheme.colors.desktop,
          taskbar: custom.taskbar,
          window: custom.window,
          accent: custom.accent,
        },
        window: {
          ...baseTheme.window,
          ...theme?.window,
        },
        taskbar: {
          ...baseTheme.taskbar,
          ...theme?.taskbar,
        },
        desktop: {
          ...baseTheme.desktop,
          ...theme?.desktop,
        },
      };
    }

    if (!theme) {
      return baseTheme;
    }

    return {
      mode: theme.mode ?? baseTheme.mode,
      colors: {
        desktop: theme.colors?.desktop ?? baseTheme.colors.desktop,
        taskbar: theme.colors?.taskbar ?? baseTheme.colors.taskbar,
        window: theme.colors?.window ?? baseTheme.colors.window,
        accent: theme.colors?.accent ?? baseTheme.colors.accent,
      },
      window: {
        ...baseTheme.window,
        ...theme.window,
      },
      taskbar: {
        ...baseTheme.taskbar,
        ...theme.taskbar,
      },
      desktop: {
        ...baseTheme.desktop,
        ...theme.desktop,
      },
    };
  }, [mode, theme]);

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
