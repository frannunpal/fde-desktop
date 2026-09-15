import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { DatePicker } from '@mantine/dates';
import { useSettingsStore } from '../../stores/settingsStore';
import { useDesktopStore } from '../../stores/desktopStore';
import { useUserStore, DEFAULT_USER } from '../../stores/userStore';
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
import { APP_IDS } from '../../constants/appIds';
import Desktop from '../Desktop/Desktop';
import Taskbar from '../Taskbar/Taskbar';
import Window from '../Window/Window';
import DesktopIcon from '../DesktopIcon/DesktopIcon';
import CreateItemContextMenu from '../ContextMenu/CreateItemContextMenu';
import PortraitWarning from '../Shared/PortraitWarning/PortraitWarning';
import UserLoginScreen from '../UserLoginScreen/UserLoginScreen';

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
  const currentUser = useUserStore(state => state.currentUser);
  const multiUserEnvironment = useSettingsStore(state => state.multiUserEnvironment);
  const [userDismissed, setUserDismissed] = useState(false);
  const [calendarValue, setCalendarValue] = useState<string | null>(null);
  const welcomeOpenedRef = useRef(false);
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

  // Load users synchronously before first render — enables auto-login
  // without flashing UserLoginScreen (loadUsers is idempotent, reads localStorage)
  if (!useUserStore.getState().isLoaded) {
    useUserStore.getState().loadUsers();
  }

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

  // Deps are the active user only, never `openApp`: that callback's identity changes
  // whenever the custom-app list changes, and re-running this effect would re-initialize
  // the filesystem, invalidating the node ids the UI is holding.
  useEffect(() => {
    migrateStorage().finally(() => {
      // In single-user mode (multiUserEnvironment: false), don't pass userId
      // to the filesystem — use the workspace root directly.
      // In multi-user mode, pass the userId for user-scoped storage.
      const userId = multiUserEnvironment ? useUserStore.getState().currentUser?.id : undefined;
      initFs(userId);
    });
  }, [initFs, multiUserEnvironment, currentUser?.id]);

  // First-launch welcome window. Lives outside the init effect so an `openApp` identity
  // change cannot re-initialize the filesystem; still waits for the fs to be ready.
  useEffect(() => {
    if (!isFsReady || welcomeOpenedRef.current) return;
    const { firstLaunchCompleted, setFirstLaunchCompleted } = useSettingsStore.getState();
    if (firstLaunchCompleted) return;
    welcomeOpenedRef.current = true;
    openApp(initialApp ?? APP_IDS.WELCOME);
    setFirstLaunchCompleted();
  }, [isFsReady, openApp, initialApp]);

  // Auto-login for test / single-user modes. Kept out of the render phase:
  // writing to the store while rendering triggers React's
  // "Cannot update a component while rendering a different component" warning.
  useEffect(() => {
    if (currentUser || multiUserEnvironment) return;

    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SKIP_LOGIN === 'true') {
      // Test mode: auto-create a test admin user
      const key = 'fde-desktop:user-accounts';
      if (!localStorage.getItem(key)) {
        const testUser = {
          id: 'test-user',
          name: 'Test',
          isAdmin: true,
          rememberSession: true,
          autoLogin: true,
          createdAt: 0,
        };
        localStorage.setItem(key, JSON.stringify({ version: 1, users: [testUser] }));
        localStorage.setItem('fde-desktop:current-user-id', 'test-user');
      }
      useUserStore.getState().loadUsers();
      return;
    }

    // Single-user mode: auto-login with virtual DEFAULT_USER (separate from multi-user accounts)
    useUserStore.getState().setCurrentUser(DEFAULT_USER);
  }, [currentUser, multiUserEnvironment]);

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
    (appId: string, contentDataOrNodeId?: string | Record<string, unknown>) => {
      let contentData: Record<string, unknown> | undefined;

      if (typeof contentDataOrNodeId === 'string') {
        const nodeId = contentDataOrNodeId;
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
      } else if (typeof contentDataOrNodeId === 'object') {
        contentData = contentDataOrNodeId;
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
    // If we have a currentUser but fs isn't ready yet, show a loading state
    // instead of returning null (which causes a gray/blank flash)
    if (currentUser) {
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0a0a1a',
            color: '#00f0ff',
            fontFamily: 'monospace',
            fontSize: 14,
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ opacity: 0.6 }}>Cargando escritorio...</div>
          <div
            style={{
              width: 120,
              height: 2,
              background: 'rgba(0,240,255,0.1)',
              borderRadius: 1,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: '30%',
                height: '100%',
                background: '#00f0ff',
                borderRadius: 1,
                animation: 'fde-loading-bar 1.2s ease-in-out infinite',
              }}
            />
          </div>
          <style>{`@keyframes fde-loading-bar { 0% { transform: translateX(-100%); } 100% { transform: translateX(400%); } }`}</style>
        </div>
      );
    }
    return null;
  }

  // Multi-user mode with no selected user → login screen. Test / single-user
  // auto-login is handled by the effect above (never during render).
  if (!currentUser && multiUserEnvironment) {
    return <UserLoginScreen />;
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
      <Taskbar
        calendarSlot={
          <DatePicker
            value={calendarValue}
            onChange={(value: unknown) => setCalendarValue(value as string | null)}
            size="sm"
          />
        }
      />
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
