import React, { useState, useCallback, useMemo } from 'react';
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
  theme?: PartialFdeTheme;
}

export function ThemeProvider({
  children,
  initialMode = 'light',
  theme,
}: ThemeProviderProps): React.ReactElement {
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  const toggle = useCallback((): void => {
    setMode(current => (current === 'light' ? 'dark' : 'light'));
  }, []);

  const getTheme = useCallback((): FdeTheme => {
    const baseTheme = DEFAULT_FDE_THEME[mode];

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

  const value = useMemo(
    (): IThemeProvider => ({
      getTheme,
      setMode,
      toggle,
    }),
    [getTheme, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
