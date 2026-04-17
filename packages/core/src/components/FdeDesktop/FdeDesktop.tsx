import { useState, useEffect, useMemo, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { MantineProvider, createTheme, type MantineThemeOverride } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { PartialFdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';
import type { AppRegistryEntry } from '../Window/helperRegistry';
import { initCoreRegistry, registerComponents } from '../Window/helperRegistry';
import type { AppEntry } from '../../constants/apps';
import { registerCustomApps } from '../../constants/apps';
import { ThemeProvider } from '../Theme/ThemeProvider';
import { useTheme } from '../Theme/useTheme';
import { DEFAULT_MANTINE_THEME } from '../Theme/defaultMantineTheme';
import { FdeContext } from '../FdeProvider/FdeContext';
import { WindowButtonRegistryProvider } from '../../hooks/useWindowButtonRegistry';
import { DragDropProvider, DragOverlayComponent } from '../../hooks/useDragDrop';
import type { DragItemData, DropTarget } from '../../hooks/useDragDrop';
import { useDropMenu } from '../../hooks/useDropMenu';
import { usePendingFsDropConsumer } from '../../hooks/usePendingFsDropConsumer';
import Desktop from '../Desktop/Desktop';
import Taskbar from '../Taskbar/Taskbar';
import Window from '../Window/Window';
import DesktopIcon from '../DesktopIcon/DesktopIcon';
import CreateItemContextMenu from '../ContextMenu/CreateItemContextMenu';
import PortraitWarning from '../Shared/PortraitWarning/PortraitWarning';
import { useDesktopStore } from '../../stores/desktopStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useOpenApp } from '../../hooks/useOpenApp';
import { useDeviceDetection } from '../../hooks/useDeviceDetection';
import { useNotifications } from '../../hooks/useNotifications';
import { useResolvedUrl } from '../../hooks/useResolvedUrl';
import { useSystemTheme } from '../../hooks/useSystemTheme';
import { useAppUpdate } from '../../hooks/useAppUpdate';
import { useApplyFont } from '../../hooks/useApplyFont';
import { useLanguageSync } from '../../hooks/useLanguageSync';
import { useCustomAppLifecycle } from '../../hooks/useCustomAppHMR';
import { getAppIdForMime } from '../../utils/getAppIdForMime';
import { buildPath } from '../../utils/buildBreadcrumbs';
import { migrateStorage } from '../../infrastructure/Migration/migrateStorage';
import { prefetchApps } from '../../infrastructure/prefetchApps';
import { initializeFdeApi, isFdeApiInitialized } from '../../infrastructure/adapters/FdeApiAdapter';
import { DEFAULT_WALLPAPER_URL } from '../../constants/wallpaper';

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

// Module-level flag to prevent double-initialization in React StrictMode
let seedStarted = false;

function FdeDesktopContent({
  defaultWallpaper,
  initialApp,
  prefetchLoaders,
}: {
  defaultWallpaper?: string;
  initialApp?: string;
  prefetchLoaders?: Array<{ id: string; loader: () => Promise<unknown> }>;
}): React.ReactElement | null {
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const wallpaperModule = useSettingsStore(state => state.wallpaperModule);
  const resolvedWallpaper = useResolvedUrl(wallpaper ?? undefined);
  const desktopWallpaper =
    wallpaperModule === 'gradient'
      ? (wallpaper ?? undefined)
      : (resolvedWallpaper ?? defaultWallpaper ?? DEFAULT_WALLPAPER_URL);
  const windows = useDesktopStore(state => state.windows);
  const icons = useDesktopStore(state => state.icons);
  const initFs = useDesktopStore(state => state.initFs);
  const isFsReady = useDesktopStore(state => state.isFsReady);
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const openContextMenu = useDesktopStore(state => state.openContextMenu);
  const filesCurrentFolderId = useDesktopStore(state => state.filesCurrentFolderId);
  const desktopFolderId = useDesktopStore(state => state.desktopFolderId);
  const setPendingFsDrop = useDesktopStore(state => state.setPendingFsDrop);
  const closeWindow = useDesktopStore(state => state.closeWindow);
  const openApp = useOpenApp();
  const { shouldShowWarning } = useDeviceDetection();
  const { notify } = useNotifications();
  const [userDismissed, setUserDismissed] = useState(false);
  const { showDropMenu: showDesktopDropMenu, DropMenuElement: DesktopDropMenuElement } =
    useDropMenu({ desktopMode: true });
  const { showDropMenu: showFilesDropMenu, DropMenuElement: FilesDropMenuElement } = useDropMenu();
  usePendingFsDropConsumer(filesCurrentFolderId, showFilesDropMenu);

  useSystemTheme();
  useAppUpdate();
  useApplyFont();
  useLanguageSync();
  useCustomAppLifecycle();

  useEffect(() => {
    if (!isFdeApiInitialized()) {
      initializeFdeApi();
    }
  }, []);

  useEffect(() => {
    if (!isFsReady) return;
    const loader = document.getElementById('initial-loader');
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => loader.remove(), 200);
    }
  }, [isFsReady]);

  useEffect(() => {
    if (!prefetchLoaders?.length) return;
    const timer = setTimeout(() => {
      prefetchApps(prefetchLoaders);
    }, 3000);
    return () => clearTimeout(timer);
  }, [prefetchLoaders]);

  useEffect(() => {
    if (seedStarted) return;
    seedStarted = true;

    migrateStorage().finally(() => {
      initFs();
      if (initialApp) {
        openApp(initialApp);
      }
    });
  }, [initFs, openApp, initialApp]);

  const handleDesktopContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'desktop');
    },
    [openContextMenu],
  );

  const handleIconContextMenu = useCallback(
    (e: React.MouseEvent, nodeId: string) => {
      e.preventDefault();
      e.stopPropagation();
      openContextMenu(e.clientX, e.clientY, 'desktop', nodeId);
    },
    [openContextMenu],
  );

  const handleOpenApp = useCallback(
    (appId: string, nodeId?: string) => {
      let contentData: Record<string, unknown> | undefined;

      if (nodeId) {
        const node = fsNodes.find(n => n.id === nodeId);

        if (node?.type === 'folder') {
          contentData = { initialFolderId: nodeId };
        } else if (node?.type === 'file') {
          const result = getAppIdForMime(node);

          if (!result) {
            notify(
              'Unsupported file type',
              'The type of file you are trying to open is not supported currently',
              { fcIcon: 'FcDeleteRow' },
            );
            return;
          }

          if (result.appId !== appId) {
            notify(
              'File type mismatch',
              `Opening "${node.name}" as ${result.appId} instead of ${appId}`,
              {
                fcIcon: 'FcDeleteRow',
              },
            );
          }

          openApp(result.appId, { contentData: result.contentData });
          return;
        }
      }

      openApp(appId, { contentData });
    },
    [openApp, fsNodes, notify],
  );

  const buildFilesPath = (): string => {
    return buildPath(filesCurrentFolderId, fsNodes);
  };

  const handleGlobalDrop = useCallback(
    (item: DragItemData, target: DropTarget, position: { x: number; y: number }) => {
      // --- Drop sobre ventana ---
      if (target.type === 'window' && target.metadata?.appId) {
        if (!target.metadata.isCompatible) return;

        const node = fsNodes.find(n => n.id === item.id);
        if (!node) return;

        const targetAppId = target.metadata.appId;

        if (targetAppId === 'files') {
          const meta = target.metadata.currentFolderId as string | null | undefined;
          const targetFolderId = meta != null ? meta : 'root';
          setPendingFsDrop({ nodeId: item.id, targetFolderId, position });
          return;
        }

        if (node.type !== 'file') return;
        const fileNode = node;

        const result = getAppIdForMime(fileNode);
        if (!result) return;

        // Close the target window and reopen it with new contentData at the same position/size.
        // Apps initialise from contentData on mount, so a remount is the reliable way to update them.
        const windowId = target.id.replace('window-drop-', '');
        const existingWindow = windows.find(w => w.id === windowId && w.isOpen);
        if (existingWindow && result.appId === targetAppId) {
          closeWindow(existingWindow.id);
          openApp(result.appId, {
            contentData: result.contentData,
            position: { x: existingWindow.x, y: existingWindow.y },
            size: { width: existingWindow.width, height: existingWindow.height },
          });
        } else {
          openApp(result.appId, { contentData: result.contentData });
        }
        return;
      }

      // --- Drop sobre carpeta del filesystem (p.ej. main de FilesApp) ---
      if (target.type === 'filesystem-folder') {
        setPendingFsDrop({ nodeId: item.id, targetFolderId: target.id, position });
        return;
      }

      // --- Drop sobre el escritorio ---
      if (target.type === 'desktop' && desktopFolderId) {
        // Items del escritorio soltados en el Desktop no hacen nada (ya están aquí)
        if (item.sourceType === 'desktop') return;

        // Items de FilesApp u otros orígenes → mostrar menú mover/copiar al escritorio
        showDesktopDropMenu({
          nodeId: item.id,
          targetFolderId: desktopFolderId,
          position,
        });
      }
    },
    [
      fsNodes,
      windows,
      setPendingFsDrop,
      closeWindow,
      openApp,
      desktopFolderId,
      showDesktopDropMenu,
    ],
  );

  if (!isFsReady) {
    return null;
  }

  return (
    <DragDropProvider onDrop={handleGlobalDrop}>
      {shouldShowWarning && !userDismissed && (
        <PortraitWarning onDismiss={() => setUserDismissed(true)} />
      )}
      <Desktop
        wallpaper={desktopWallpaper}
        wallpaperModule={wallpaperModule}
        onContextMenu={handleDesktopContextMenu}
      >
        {icons.map(icon => (
          <DesktopIcon
            key={icon.id}
            icon={icon}
            onDoubleClick={handleOpenApp}
            onContextMenu={handleIconContextMenu}
          />
        ))}
        <AnimatePresence>
          {windows.map(win => (
            <Window key={win.id} window={win} />
          ))}
        </AnimatePresence>
      </Desktop>
      <Taskbar />
      <CreateItemContextMenu owner="desktop" parentId={desktopFolderId} currentPath="/home" />
      <CreateItemContextMenu
        owner="files"
        parentId={filesCurrentFolderId}
        currentPath={buildFilesPath()}
      />
      <DragOverlayComponent />
      {DesktopDropMenuElement}
      {FilesDropMenuElement}
    </DragDropProvider>
  );
}

function FdeDesktopInner({
  children,
  isReady,
  error,
  defaultWallpaper,
  initialApp,
  prefetchLoaders,
}: {
  children?: React.ReactNode;
  isReady: boolean;
  error: Error | null;
  defaultWallpaper?: string;
  initialApp?: string;
  prefetchLoaders?: Array<{ id: string; loader: () => Promise<unknown> }>;
}): React.ReactElement {
  const themeValue = useTheme();
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const toggleTheme = useSettingsStore(state => state.toggleTheme);

  const contextValue = useMemo(
    () => ({
      fs: isReady ? null : null,
      isReady,
      error,
      theme: themeValue,
      setThemeMode,
      toggleTheme,
    }),
    [isReady, error, themeValue, setThemeMode, toggleTheme],
  );

  if (children) {
    return (
      <WindowButtonRegistryProvider>
        <FdeContext.Provider value={contextValue}>{children}</FdeContext.Provider>
      </WindowButtonRegistryProvider>
    );
  }

  return (
    <WindowButtonRegistryProvider>
      <FdeContext.Provider value={contextValue}>
        <FdeDesktopContent
          defaultWallpaper={defaultWallpaper}
          initialApp={initialApp}
          prefetchLoaders={prefetchLoaders}
        />
      </FdeContext.Provider>
    </WindowButtonRegistryProvider>
  );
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
        <ThemeProvider mode={mode} theme={theme}>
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
