import React, { useState, useEffect, useMemo } from 'react';
import { MantineProvider, createTheme, type MantineThemeOverride } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { PartialFdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';
import { ThemeProvider } from '../Theme/ThemeProvider';
import { useTheme } from '../Theme/useTheme';
import { DEFAULT_MANTINE_THEME } from '../Theme/defaultMantineTheme';
import { FdeContext } from './FdeContext';
import { useSettingsStore } from '../../stores/settingsStore';
import { getSkinById } from '../../skins';

const defaultQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: Infinity,
    },
  },
});

export interface FdeProviderProps {
  children: React.ReactNode;
  fileSystem: IFileSystem;
  initialMode?: ThemeMode;
  theme?: PartialFdeTheme;
  mantineTheme?: MantineThemeOverride;
  fallback?: React.ReactNode;
  onError?: (error: Error) => void;
  queryClient?: QueryClient;
}

function FdeProviderInner({
  children,
  fileSystem,
  isReady,
  error,
}: {
  children: React.ReactNode;
  fileSystem: IFileSystem;
  isReady: boolean;
  error: Error | null;
}): React.ReactElement {
  const themeValue = useTheme();
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const toggleTheme = useSettingsStore(state => state.toggleTheme);

  const contextValue = useMemo(
    () => ({
      fs: isReady ? fileSystem : null,
      isReady,
      error,
      theme: themeValue,
      setThemeMode,
      toggleTheme,
    }),
    [fileSystem, isReady, error, themeValue, setThemeMode, toggleTheme],
  );

  return <FdeContext.Provider value={contextValue}>{children}</FdeContext.Provider>;
}

export function FdeProvider({
  children,
  fileSystem,
  initialMode,
  theme,
  mantineTheme,
  fallback = null,
  onError,
  queryClient = defaultQueryClient,
}: FdeProviderProps): React.ReactElement {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  // Subscribe directly to store so MantineProvider and ThemeProvider always reflect current mode
  const mode = useSettingsStore(state => state.theme.mode);
  const setThemeModeStore = useSettingsStore(state => state.setThemeMode);
  const activeSkinId = useSettingsStore(state => state.activeSkinId);
  const skin = useMemo(() => getSkinById(activeSkinId), [activeSkinId]);

  // Apply initialMode prop on first render if provided
  useEffect(() => {
    if (initialMode) {
      setThemeModeStore(initialMode);
    }
    // Only run on mount: we only want to apply the initialMode prop once,
    // not re-apply it if the prop changes later.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={mergedMantineTheme} forceColorScheme={mode}>
        <ThemeProvider mode={mode} theme={theme} skin={skin}>
          <FdeProviderInner fileSystem={fileSystem} isReady={isReady} error={error}>
            {children}
          </FdeProviderInner>
        </ThemeProvider>
      </MantineProvider>
    </QueryClientProvider>
  );
}
