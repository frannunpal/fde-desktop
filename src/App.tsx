import { useEffect, useCallback, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { MantineProvider } from '@mantine/core';
import {
  useDesktopStore,
  useSettingsStore,
  initializeFdeApi,
  isFdeApiInitialized,
  Desktop,
  DesktopIcon,
  Window,
  Taskbar,
  useSystemTheme,
  useOpenApp,
  useDeviceDetection,
  useNotifications,
  useResolvedUrl,
  WindowButtonRegistryProvider,
  getAppIdForMime,
  type FileNode,
} from '@fde-desktop/fde-core';
import { migrateStorage } from '@infrastructure/Migration/migrateStorage';
import CreateItemContextMenu from '@presentation/Components/ContextMenu/CreateItemContextMenu';
import PortraitWarning from '@presentation/Components/PortraitWarning/PortraitWarning';
import { useAppUpdate } from '@presentation/Hooks/useAppUpdate';
import { useApplyFont } from '@presentation/Hooks/useApplyFont';
import { useLanguageSync } from '@presentation/Hooks/useLanguageSync';
import { prefetchApps } from '@infrastructure/prefetchApps';
import { useCustomAppLifecycle } from '@shared/Hooks/useCustomAppHMR';
import defaultWallpaper from '/Images/wallpaper.jpg';

let seedStarted = false;

function App() {
  const theme = useSettingsStore(state => state.theme);
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const resolvedWallpaper = useResolvedUrl(wallpaper ?? undefined);
  const windows = useDesktopStore(state => state.windows);
  const icons = useDesktopStore(state => state.icons);
  const initFs = useDesktopStore(state => state.initFs);
  const isFsReady = useDesktopStore(state => state.isFsReady);
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const openContextMenu = useDesktopStore(state => state.openContextMenu);
  const filesCurrentFolderId = useDesktopStore(state => state.filesCurrentFolderId);
  const desktopFolderId = useDesktopStore(state => state.desktopFolderId);
  const openApp = useOpenApp();
  const { shouldShowWarning } = useDeviceDetection();
  const { notify } = useNotifications();
  const [userDismissed, setUserDismissed] = useState(false);

  // Initialize FdeApi before any app can use it
  useEffect(() => {
    if (!isFdeApiInitialized()) {
      console.log('[App] Initializing FdeApi...');
      initializeFdeApi();
    }
  }, []);

  // Hide initial loader once filesystem is ready
  useEffect(() => {
    if (!isFsReady) return;
    const loader = document.getElementById('initial-loader');
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => loader.remove(), 200);
    }
  }, [isFsReady]);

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

  useSystemTheme();
  useAppUpdate();
  useApplyFont();
  useLanguageSync();
  useCustomAppLifecycle();

  // Prefetch lazy-loaded apps after initial load
  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchApps([
        { id: 'notepad', loader: () => import('@presentation/Components/Apps/NotesApp/NotesApp') },
        {
          id: 'menuedit',
          loader: () => import('@presentation/Components/Apps/MenuEditApp/MenuEditApp'),
        },
        {
          id: 'calendar',
          loader: () => import('@fde-desktop/fde-core'),
        },
        {
          id: 'dos-emulator',
          loader: () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
        },
      ]);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (seedStarted) return;
    seedStarted = true;

    // Run storage migration, then initialize filesystem
    migrateStorage().finally(() => {
      initFs();
      openApp('welcome');
    });
  }, [initFs, openApp]);

  const handleOpenApp = useCallback(
    (appId: string, nodeId?: string) => {
      let contentData: Record<string, unknown> | undefined;

      if (nodeId) {
        const node = fsNodes.find(n => n.id === nodeId);

        if (node?.type === 'folder') {
          contentData = { initialFolderId: nodeId };
        } else if (node?.type === 'file') {
          const result = getAppIdForMime(node as FileNode);

          if (!result) {
            console.warn(
              `[handleOpenApp] Unsupported mimeType="${node.mimeType}" for file "${node.name}"`,
            );
            notify(
              'Unsupported file type',
              'The type of file you are trying to open is not supported currently',
              { fcIcon: 'FcDeleteRow' },
            );
            return;
          }

          if (result.appId !== appId) {
            console.warn(
              `[handleOpenApp] AppId mismatch: icon.appId="${appId}", calculated="${result.appId}". ` +
                `File: "${node.name}", mimeType: "${node.mimeType}". Using calculated appId.`,
            );
            notify(
              'File type mismatch',
              `Opening "${node.name}" as ${result.appId} instead of ${appId}`,
              { fcIcon: 'FcDeleteRow' },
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
    const crumbs: string[] = ['/home'];
    let id: string | null = filesCurrentFolderId;
    const trail: string[] = [];
    while (id !== null) {
      const node = fsNodes.find(n => n.id === id);
      if (!node) break;
      trail.unshift(node.name);
      id = node.parentId;
    }
    return [...crumbs, ...trail].join('/');
  };

  // CSS loader is visible while filesystem initializes
  if (!isFsReady) {
    return null;
  }

  return (
    <WindowButtonRegistryProvider>
      <MantineProvider forceColorScheme={theme.mode}>
        {shouldShowWarning && !userDismissed && (
          <PortraitWarning onDismiss={() => setUserDismissed(true)} />
        )}
        <Desktop
          wallpaper={resolvedWallpaper ?? defaultWallpaper}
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
      </MantineProvider>
    </WindowButtonRegistryProvider>
  );
}

export default App;
