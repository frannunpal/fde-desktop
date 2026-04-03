import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MantineProvider, createTheme, type MantineThemeOverride } from '@mantine/core';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { PartialFdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';
import { ThemeProvider } from '../Theme/ThemeProvider';
import { useTheme } from '../Theme/useTheme';
import { DEFAULT_MANTINE_THEME } from '../Theme/defaultMantineTheme';
import { FdeContext } from './FdeContext';

export interface FdeProviderProps {
  children: React.ReactNode;
  fileSystem: IFileSystem;
  initialMode?: ThemeMode;
  theme?: PartialFdeTheme;
  mantineTheme?: MantineThemeOverride;
  fallback?: React.ReactNode;
  onError?: (error: Error) => void;
}

function FdeProviderInner({
  children,
  fileSystem,
  isReady,
  error,
  setMode,
  toggleTheme,
}: {
  children: React.ReactNode;
  fileSystem: IFileSystem;
  isReady: boolean;
  error: Error | null;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}): React.ReactElement {
  const themeValue = useTheme();

  const contextValue = useMemo(
    () => ({
      fs: isReady ? fileSystem : null,
      isReady,
      error,
      theme: themeValue,
      setThemeMode: setMode,
      toggleTheme,
    }),
    [fileSystem, isReady, error, themeValue, setMode, toggleTheme],
  );

  return <FdeContext.Provider value={contextValue}>{children}</FdeContext.Provider>;
}

export function FdeProvider({
  children,
  fileSystem,
  initialMode = 'light',
  theme,
  mantineTheme,
  fallback = null,
  onError,
}: FdeProviderProps): React.ReactElement {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    let mounted = true;

    const initFs = async (): Promise<void> => {
      try {
        await fileSystem.initialize();
        if (mounted) {
          setIsReady(true);
        }
      } catch (err) {
        const initError = err instanceof Error ? err : new Error(String(err));
        if (mounted) {
          setError(initError);
          onError?.(initError);
        }
      }
    };

    initFs();

    return () => {
      mounted = false;
    };
  }, [fileSystem, onError]);

  const toggleTheme = useCallback((): void => {
    setMode(current => (current === 'light' ? 'dark' : 'light'));
  }, []);

  const mergedMantineTheme = useMemo(() => {
    return createTheme({
      ...DEFAULT_MANTINE_THEME,
      ...mantineTheme,
    });
  }, [mantineTheme]);

  if (error) {
    return <>{fallback}</>;
  }

  if (!isReady) {
    return <>{fallback}</>;
  }

  return (
    <MantineProvider theme={mergedMantineTheme}>
      <ThemeProvider initialMode={mode} theme={theme}>
        <FdeProviderInner
          fileSystem={fileSystem}
          isReady={isReady}
          error={error}
          setMode={setMode}
          toggleTheme={toggleTheme}
        >
          {children}
        </FdeProviderInner>
      </ThemeProvider>
    </MantineProvider>
  );
}
