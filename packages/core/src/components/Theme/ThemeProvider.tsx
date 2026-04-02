import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type {
  FdeTheme,
  PartialFdeTheme,
  ThemeMode,
  IThemeProvider,
} from '../../interfaces/IThemeProvider';
import { DEFAULT_FDE_THEME } from './defaultTheme';

const ThemeContext = createContext<IThemeProvider | undefined>(undefined);

export function useTheme(): FdeTheme {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context.getTheme();
}

export function useThemeContext(): IThemeProvider {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return context;
}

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
