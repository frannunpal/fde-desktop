import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { useDesktopStore } from '../../stores/desktopStore';
import { useOpenApp } from '../../hooks/useOpenApp';
import { useDeviceDetection } from '../../hooks/useDeviceDetection';
import { useNotifications } from '../../hooks/useNotifications';
import { useResolvedUrl } from '../../hooks/useResolvedUrl';
import { useSystemTheme } from '../../hooks/useSystemTheme';
import { useAppUpdate } from '../../hooks/useAppUpdate';
import { useApplyFont } from '../../hooks/useApplyFont';
import { useLanguageSync } from '../../hooks/useLanguageSync';
import { useSoundPreload } from '../../hooks/useSoundPreload';
import { useCustomAppLifecycle } from '../../hooks/useCustomAppHMR';
import { useDropMenu } from '../../hooks/useDropMenu';
import { usePendingFsDropConsumer } from '../../hooks/usePendingFsDropConsumer';
import { useGlobalDropHandler } from '../../hooks/useGlobalDropHandler';
import { DragDropProvider, DragOverlayComponent } from '../../hooks/useDragDrop';
import { getAppIdForMime } from '../../utils/getAppIdForMime';
import { buildPath } from '../../utils/buildBreadcrumbs';
import { migrateStorage } from '../../infrastructure/Migration/migrateStorage';
import { prefetchApps } from '../../infrastructure/prefetchApps';
import { initializeFdeApi, isFdeApiInitialized } from '../../infrastructure/adapters/FdeApiAdapter';
import { DEFAULT_WALLPAPER_URL } from '../../constants/wallpaper';
import Desktop from '../Desktop/Desktop';
import Taskbar from '../Taskbar/Taskbar';
import Window from '../Window/Window';
import DesktopIcon from '../DesktopIcon/DesktopIcon';
import CreateItemContextMenu from '../ContextMenu/CreateItemContextMenu';
import PortraitWarning from '../Shared/PortraitWarning/PortraitWarning';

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
  useSoundPreload();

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
      const timer = setTimeout(() => loader.remove(), 200);
      return () => clearTimeout(timer);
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
        const { firstLaunchCompleted, setFirstLaunchCompleted } = useSettingsStore.getState();
        if (!firstLaunchCompleted) {
          openApp(initialApp);
          setFirstLaunchCompleted();
        }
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

  const handleGlobalDrop = useGlobalDropHandler({ showDesktopDropMenu });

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

export default FdeDesktopContent;
