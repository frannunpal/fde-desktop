import { useState, useEffect, useMemo } from 'react';
import { MantineProvider, createTheme, type MantineThemeOverride } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { PartialFdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';
import type { AppRegistryEntry } from '../Window/helperRegistry';
import { initCoreRegistry, registerComponents } from '../Window/helperRegistry';
import type { AppEntry } from '../../constants/apps';
import { registerCustomApps } from '../../constants/apps';
import { ThemeProvider } from '../Theme/ThemeProvider';
import { useSkin } from '../Theme/useSkin';
import { DEFAULT_MANTINE_THEME } from '../Theme/defaultMantineTheme';
import { useSettingsStore } from '../../stores/settingsStore';
import FdeDesktopInner from './FdeDesktopInner';

const defaultQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: Infinity,
    },
  },
});

// Initialize core registry synchronously at module load
// This ensures apps can be resolved before first render
initCoreRegistry();

export interface FdeDesktopProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode;
  theme?: PartialFdeTheme;
  mantineTheme?: MantineThemeOverride;
  fileSystem?: IFileSystem;
  initialMode?: ThemeMode;
  customApps?: Record<string, AppRegistryEntry>;
  /** App manifests (name, icon, dimensions) to show in the Launcher */
  appEntries?: AppEntry[];
  onError?: (error: Error) => void;
  /** URL or import of the default wallpaper image */
  defaultWallpaper?: string;
  /** App ID to open on startup */
  initialApp?: string;
  /** Loaders to prefetch in the background after startup */
  prefetchLoaders?: Array<{ id: string; loader: () => Promise<unknown> }>;
  /** Custom QueryClient instance (uses default if not provided) */
  queryClient?: QueryClient;
}

export function FdeDesktop({
  children,
  fallback = null,
  theme,
  mantineTheme,
  fileSystem,
  initialMode,
  customApps,
  appEntries,
  onError,
  defaultWallpaper,
  initialApp,
  prefetchLoaders,
  queryClient = defaultQueryClient,
}: FdeDesktopProps): React.ReactElement {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  // Subscribe to settingsStore for mode so toggles from Taskbar propagate immediately
  const storeMode = useSettingsStore(state => state.theme.mode);
  // Get the active skin (resolves from SKINS_REGISTRY via useSkin hook)
  const activeSkin = useSkin();
  // initialMode prop overrides store only on first render; after that store is authoritative
  const [modeOverride] = useState<ThemeMode | undefined>(initialMode);
  const mode: ThemeMode = modeOverride ?? storeMode;

  useEffect(() => {
    let mounted = true;

    const init = async (): Promise<void> => {
      try {
        if (appEntries) {
          registerCustomApps(appEntries);
        }
        if (customApps) {
          // Merge metadata from appEntries into customApps registry
          const enhancedApps: Record<string, AppRegistryEntry> = { ...customApps };
          if (appEntries) {
            for (const entry of appEntries) {
              const registryEntry = enhancedApps[entry.id];
              if (registryEntry) {
                enhancedApps[entry.id] = {
                  ...registryEntry,
                  appName: registryEntry.appName ?? entry.name,
                  singleWindow: registryEntry.singleWindow ?? entry.singleWindow,
                  defaultWidth: registryEntry.defaultWidth ?? entry.defaultWidth,
                  defaultHeight: registryEntry.defaultHeight ?? entry.defaultHeight,
                  minWidth: registryEntry.minWidth ?? entry.minWidth,
                  minHeight: registryEntry.minHeight ?? entry.minHeight,
                  canMaximize: registryEntry.canMaximize ?? entry.canMaximize,
                  alwaysOnTop: registryEntry.alwaysOnTop ?? entry.alwaysOnTop,
                  icon: registryEntry.icon ?? entry.icon,
                  fcIcon: registryEntry.fcIcon ?? entry.fcIcon,
                  iconUrl: registryEntry.iconUrl ?? entry.iconUrl,
                  iconColor: registryEntry.iconColor ?? entry.iconColor,
                };
              }
            }
          }
          registerComponents(enhancedApps);
        }
      } catch (err) {
        console.error('[FdeDesktop] Failed to initialize app registry:', err);
      }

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

    init();

    return () => {
      mounted = false;
    };
  }, [fileSystem, appEntries, customApps, onError]);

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
        <ThemeProvider mode={mode} theme={theme} skin={activeSkin}>
          <FdeDesktopInner
            isReady={isReady}
            error={error}
            defaultWallpaper={defaultWallpaper}
            initialApp={initialApp}
            prefetchLoaders={prefetchLoaders}
          >
            {children}
          </FdeDesktopInner>
        </ThemeProvider>
      </MantineProvider>
    </QueryClientProvider>
  );
}
