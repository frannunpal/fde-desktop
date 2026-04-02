import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { FdeTheme, PartialFdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';
import { ThemeProvider, useTheme } from '../Theme/ThemeProvider';

export interface FdeContextValue {
  fs: IFileSystem | null;
  isReady: boolean;
  error: Error | null;
  theme: FdeTheme;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const FdeContext = createContext<FdeContextValue | undefined>(undefined);

export function useFdeContext(): FdeContextValue {
  const context = useContext(FdeContext);
  if (!context) {
    throw new Error('useFdeContext must be used within an FdeProvider');
  }
  return context;
}

export interface FdeProviderProps {
  children: React.ReactNode;
  fileSystem: IFileSystem;
  initialMode?: ThemeMode;
  theme?: PartialFdeTheme;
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

  const contextValue = useMemo<FdeContextValue>(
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

  if (error) {
    return <>{fallback}</>;
  }

  if (!isReady) {
    return <>{fallback}</>;
  }

  return (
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
  );
}
