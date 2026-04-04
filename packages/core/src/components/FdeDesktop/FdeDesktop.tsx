import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MantineProvider, createTheme, type MantineThemeOverride } from '@mantine/core';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { PartialFdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';
import { ThemeProvider } from '../Theme/ThemeProvider';
import { useTheme } from '../Theme/useTheme';
import { DEFAULT_MANTINE_THEME } from '../Theme/defaultMantineTheme';
import { FdeContext } from '../FdeProvider/FdeContext';
import Desktop from '../Desktop/Desktop';
import Taskbar from '../Taskbar/Taskbar';

export interface FdeDesktopProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode;
  theme?: PartialFdeTheme;
  mantineTheme?: MantineThemeOverride;
  fileSystem?: IFileSystem;
  initialMode?: ThemeMode;
  onError?: (error: Error) => void;
}

function FdeDesktopInner({
  children,
  isReady,
  error,
  setMode,
  toggleTheme,
}: {
  children?: React.ReactNode;
  isReady: boolean;
  error: Error | null;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}): React.ReactElement {
  const themeValue = useTheme();

  const contextValue = useMemo(
    () => ({
      fs: isReady ? null : null,
      isReady,
      error,
      theme: themeValue,
      setThemeMode: setMode,
      toggleTheme,
    }),
    [isReady, error, themeValue, setMode, toggleTheme],
  );

  if (children) {
    return <FdeContext.Provider value={contextValue}>{children}</FdeContext.Provider>;
  }

  return (
    <FdeContext.Provider value={contextValue}>
      <Desktop>
        <Taskbar />
      </Desktop>
    </FdeContext.Provider>
  );
}

export function FdeDesktop({
  children,
  fallback = null,
  theme,
  mantineTheme,
  fileSystem,
  initialMode = 'light',
  onError,
}: FdeDesktopProps): React.ReactElement {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    let mounted = true;

    const initFs = async (): Promise<void> => {
      if (!fileSystem) {
        if (mounted) setIsReady(true);
        return;
      }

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
        <FdeDesktopInner
          isReady={isReady}
          error={error}
          setMode={setMode}
          toggleTheme={toggleTheme}
        >
          {children}
        </FdeDesktopInner>
      </ThemeProvider>
    </MantineProvider>
  );
}
