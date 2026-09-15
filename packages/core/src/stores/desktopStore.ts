/**
 * Desktop Store
 *
 * The main application store managing desktop icons, windows, file system,
 * and application state. Uses raw persist() directly because it requires:
 *
 * 1. Complex partialize() - only persists specific keys
 * 2. Custom merge() - handles window restoration, launcher folders, etc.
 *
 * DO NOT refactor to createPersistedStore - this store's complexity requires
 * direct persist() usage. See createPersistedStore for simpler stores.
 *
 * For new window-scoped state, use createWindowStateStore factory.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createUserScopedStorage } from '../utils/createUserScopedStorage';
import { WindowManagerAdapter } from '../infrastructure/adapters/WindowManagerAdapter';
import { getSnapGeometry } from '../domain/windowSnapping';
import type { SnapGeometry, SnapZone } from '../domain/windowSnapping';
import { IndexedDBFileSystem } from '../infrastructure/adapters/IndexedDBFileSystem';
import { DockerFileSystemAdapter } from '../infrastructure/adapters/DockerFileSystemAdapter';
import { isDocker, isBrowser } from '../utils/getRuntime';
import { createDesktopIcon } from '../domain/entities/DesktopIcon';
import {
  createLauncherFolder,
  updateLauncherFolder as updateFolder,
} from '../domain/entities/LauncherFolder';
import { DEFAULT_LAUNCHER_FOLDERS } from '../constants/launcherFolders';
import { fetchAppManifest } from '../constants/customApps';
import type { DesktopState, DesktopSortMode } from '../interfaces';
import type { FileNode, FolderNode } from '../interfaces';
import { sortDesktopIconsByMode, sortDesktopIcons } from '../utils/sortNodes';
import { APPS, DEFAULT_WINDOW_DIMENSIONS, DESKTOP_APPS_ORDER } from '../constants/apps';
import { getAppIdForMime } from '../utils/getAppIdForMime';
import { useCustomAppStore } from './customAppStore';
import { resolveUrl } from '../utils/getBaseUrl';
import { resolveFileContent } from '../utils/resolveFileContent';
import { generateUUID } from '../utils/uuid';

type FsManifestWithSha = {
  folders: string[];
  files: { name: string; folder: string; mimeType: string; url: string }[];
  sha?: string;
};

export const fetchFsManifest = async (): Promise<FsManifestWithSha | null> => {
  const response = await fetch(resolveUrl('fs-manifest.json'));
  const isJson = response.headers.get('content-type')?.includes('application/json');
  return response.ok && isJson ? ((await response.json()) as FsManifestWithSha) : null;
};
import {
  ICON_COLUMN_WIDTH,
  ICON_ROW_HEIGHT,
  ICON_MARGIN,
  DEFAULT_VIEWPORT_WIDTH,
  DEFAULT_VIEWPORT_HEIGHT,
  TASKBAR_HEIGHT,
} from '../constants/layout';
import type { CustomAppManifest } from '../constants/customApps';

const windowManager = new WindowManagerAdapter();

function createFileSystemAdapter() {
  if (isDocker()) {
    console.log('[FileSystem] Using DockerFileSystemAdapter');
    return new DockerFileSystemAdapter();
  }
  console.log('[FileSystem] Using IndexedDBFileSystem');
  return new IndexedDBFileSystem();
}

export const fileSystem = createFileSystemAdapter();
/**
 * User the `fileSystem` singleton is currently initialized for.
 * `null` = not initialized yet. Re-initializing for the same user is destructive: adapters
 * hand out a fresh id for every node, so ids the UI already holds (desktop icons, fsNodes,
 * clipboard) become unresolvable and their operations silently do nothing.
 */
let fsInitializedForUser: string | undefined | null = null;
export const clearFileSystem = async () => {
  fsInitializedForUser = null;
  await fileSystem.clearAll();
};
export const resetFileSystem = () => {
  fsInitializedForUser = null;
  fileSystem.clearAll().catch(err => {
    console.warn('[desktopStore] resetFileSystem: clearAll failed', err);
  });
};
export const resetWindowManager = () => windowManager.reset();

/**
 * Reset desktop state to initial values.
 * Called when switching users to ensure session isolation.
 */
export const resetDesktopState = () => {
  // The next initFs must rebuild from scratch, even for the same user.
  fsInitializedForUser = null;
  useDesktopStore.setState({
    windows: [],
    snappedWindows: {},
    icons: [],
    selectedIconId: null,
    fsNodes: [],
    desktopFolderId: null,
    isFsReady: false,
    clipboard: { content: [], action: null },
    contextMenu: { x: 0, y: 0, owner: null },
    filesCurrentFolderId: null,
    notifications: [],
    launcherFolders: DEFAULT_LAUNCHER_FOLDERS,
    customApps: [],
    pendingFsDrop: null,
    lastCreatedNodeId: null,
    pinnedApps: ['settings'],
  });
  windowManager.reset();
};

export async function resolveFileUrl(url: string, signal?: AbortSignal): Promise<string> {
  if (url.startsWith('idb://')) {
    const blob = await fileSystem.getBlob(url);
    return blob ? blob.text() : '';
  }
  const src =
    url.startsWith('http') || url.startsWith('/')
      ? url
      : `${import.meta.env.BASE_URL as string}${url}`;
  const res = await fetch(src, { signal });
  return res.ok ? res.text() : '';
}

const getDesktopFolderId = (): string | null => {
  return (
    fileSystem.getRootNodes().find(n => n.type === 'folder' && n.name === 'Desktop')?.id ?? null
  );
};

interface IconPosition {
  x: number;
  y: number;
}

const calculateNextFreeSlot = (
  icons: IconPosition[],
  viewportHeight: number,
): { x: number; y: number } => {
  const occupied = new Set(icons.map(ic => `${ic.x},${ic.y}`));
  const maxRows = Math.max(1, Math.floor((viewportHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));

  for (let col = 0; ; col++) {
    const x = ICON_MARGIN + col * ICON_COLUMN_WIDTH;
    for (let row = 0; row < maxRows; row++) {
      const y = ICON_MARGIN + row * ICON_ROW_HEIGHT;
      if (!occupied.has(`${x},${y}`)) return { x, y };
    }
  }
};

const calculateSlotByIndex = (index: number, viewportHeight: number): { x: number; y: number } => {
  const maxRows = Math.max(1, Math.floor((viewportHeight - ICON_MARGIN) / ICON_ROW_HEIGHT));
  const col = Math.floor(index / maxRows);
  const row = index % maxRows;
  return {
    x: ICON_MARGIN + col * ICON_COLUMN_WIDTH,
    y: ICON_MARGIN + row * ICON_ROW_HEIGHT,
  };
};

type DesktopIconEntity = ReturnType<typeof createDesktopIcon>;
type DesktopIconInput = Omit<Parameters<typeof createDesktopIcon>[0], 'x' | 'y'>;

const appendDesktopIcon = (
  current: DesktopIconEntity[],
  input: DesktopIconInput,
  viewportHeight: number,
): DesktopIconEntity[] => {
  const pos = calculateNextFreeSlot(current, viewportHeight);
  return [...current, createDesktopIcon({ ...input, ...pos })];
};

const syncDesktopIcons = () => {
  const desktopFolderId = getDesktopFolderId();
  if (!desktopFolderId || !fileSystem.isReady()) return;

  const desktopChildren = fileSystem.getChildren(desktopFolderId);
  const desktopNodeIds = new Set(desktopChildren.map(n => n.id));
  const desktopNodeNames = new Set(desktopChildren.map(n => n.name));
  const { icons, viewportHeight } = useDesktopStore.getState();

  let updated = icons.filter(
    ic => !ic.nodeId || desktopNodeIds.has(ic.nodeId) || desktopNodeNames.has(ic.name),
  );

  for (const node of desktopChildren) {
    const existing = updated.find(ic => ic.name === node.name);
    if (!existing) {
      const isFolder = node.type === 'folder';
      const folderNode = isFolder ? (node as FolderNode) : null;
      const fileNode = !isFolder ? (node as FileNode) : null;
      const appId = isFolder ? 'files' : fileNode ? (getAppIdForMime(fileNode)?.appId ?? '') : '';
      updated = appendDesktopIcon(
        updated,
        {
          name: node.name,
          icon: isFolder ? '📁' : '📄',
          iconName: folderNode?.iconName,
          iconColor: folderNode?.iconColor,
          appId,
          nodeId: node.id,
        },
        viewportHeight,
      );
    } else if (existing.nodeId !== node.id) {
      updated = updated.map(ic => (ic.name === node.name ? { ...ic, nodeId: node.id } : ic));
    }
  }

  const sorted = sortDesktopIcons(updated);
  useDesktopStore.setState({
    icons: sorted.map((icon, i) => ({ ...icon, ...calculateSlotByIndex(i, viewportHeight) })),
  });
};

/** Snap bookkeeping for one window: where it is snapped and what to restore. */
export interface SnappedWindow {
  zone: SnapZone;
  /** Geometry the window had before its first snap — restored when unsnapped. */
  previous: SnapGeometry;
}

/** Aero-snap additions to the desktop store. */
export interface DesktopSnapState {
  /** Snapped windows by id. Not persisted: unsnap only matters in-session. */
  snappedWindows: Record<string, SnappedWindow>;
  snapWindow: (id: string, zone: SnapZone) => void;
  restoreSnappedWindow: (id: string) => void;
}

export type DesktopStoreState = DesktopState & DesktopSnapState;

export const useDesktopStore = create<DesktopStoreState>()(
  persist(
    (set, get) => ({
      windows: [],
      openWindow: input => {
        const window = windowManager.open(input);
        set(state => ({ windows: [...state.windows, window] }));
      },
      closeWindow: id => {
        windowManager.close(id);
        set(state => {
          const snappedWindows = { ...state.snappedWindows };
          delete snappedWindows[id];
          return {
            windows: state.windows.filter(w => w.id !== id),
            snappedWindows,
          };
        });
        // Close child windows recursively
        const closeChildren = (parentId: string) => {
          const children = useDesktopStore.getState().windows.filter(w => w.parentId === parentId);
          for (const child of children) {
            useDesktopStore.getState().closeWindow(child.id);
          }
        };
        closeChildren(id);
      },
      minimizeWindow: id => {
        windowManager.minimize(id);
        set(state => ({
          windows: state.windows.map(w => (w.id === id ? { ...w, state: 'minimized' } : w)),
        }));
      },
      maximizeWindow: id => {
        windowManager.maximize(id);
        set(state => ({
          windows: state.windows.map(w => (w.id === id ? { ...w, state: 'maximized' } : w)),
        }));
      },
      restoreWindow: id => {
        windowManager.restore(id);
        set(state => ({
          windows: state.windows.map(w => (w.id === id ? { ...w, state: 'normal' } : w)),
        }));
      },
      focusWindow: id => {
        windowManager.focus(id);
        const updated = windowManager.getById(id);
        if (!updated) return;
        set(state => ({
          windows: state.windows.map(w => (w.id === id ? updated : w)),
        }));
      },
      moveWindow: (id, x, y) => {
        windowManager.move(id, x, y);
        set(state => ({
          windows: state.windows.map(w => (w.id === id ? { ...w, x, y } : w)),
        }));
      },
      resizeWindow: (id, width, height) => {
        windowManager.resize(id, width, height);
        set(state => ({
          windows: state.windows.map(w => (w.id === id ? { ...w, width, height } : w)),
        }));
      },
      snappedWindows: {},
      snapWindow: (id, zone) => {
        const window = get().windows.find(w => w.id === id);
        if (!window) return;
        const { viewportWidth, viewportHeight } = get();
        if (!(viewportWidth > 0) || !(viewportHeight > 0)) return;
        const geometry = getSnapGeometry(zone, {
          width: viewportWidth,
          height: viewportHeight,
        });
        const windowState = zone === 'maximized' ? 'maximized' : 'normal';
        // Re-snapping keeps the geometry from before the first snap, so the
        // window comes back to its original size when unsnapped.
        const previous = get().snappedWindows[id]?.previous ?? {
          x: window.x,
          y: window.y,
          width: window.width,
          height: window.height,
        };
        windowManager.applyGeometry(id, geometry, windowState);
        set(current => ({
          windows: current.windows.map(w =>
            w.id === id ? { ...w, ...geometry, state: windowState } : w,
          ),
          snappedWindows: { ...current.snappedWindows, [id]: { zone, previous } },
        }));
      },
      restoreSnappedWindow: id => {
        const window = get().windows.find(w => w.id === id);
        if (!window) return;
        const snapped = get().snappedWindows[id];
        // Nothing to restore: the window is neither snapped nor maximized.
        if (!snapped && window.state === 'normal') return;
        const geometry = snapped?.previous ?? {
          x: window.x,
          y: window.y,
          width: window.width,
          height: window.height,
        };
        windowManager.applyGeometry(id, geometry, 'normal');
        set(current => {
          const snappedWindows = { ...current.snappedWindows };
          delete snappedWindows[id];
          return {
            windows: current.windows.map(w =>
              w.id === id ? { ...w, ...geometry, state: 'normal' } : w,
            ),
            snappedWindows,
          };
        });
      },
      icons: [],
      selectedIconId: null,
      selectIcon: (id: string | null) => {
        set({ selectedIconId: id });
      },
      addIcon: input => {
        const icon = createDesktopIcon(input);
        set(state => ({ icons: [...state.icons, icon] }));
      },
      removeIcon: id => {
        set(state => ({ icons: state.icons.filter(i => i.id !== id) }));
      },
      fsNodes: [],
      desktopFolderId: null,
      isFsReady: false,
      initFs: async (userId?: string) => {
        try {
          // Re-initializing regenerates every node id, orphaning the ids the UI holds
          // (icons, fsNodes, clipboard) — so only do it for a different user.
          const initializedForUser = fileSystem.isReady() && fsInitializedForUser === userId;

          if (!initializedForUser) {
            if (fileSystem.isReady()) {
              await fileSystem.reinitialize(userId);
            } else {
              await fileSystem.initialize(userId);
            }
            fsInitializedForUser = userId;
          }

          if (!fileSystem.isReady()) {
            console.warn('[DesktopStore] Filesystem not ready after init attempt');
            return;
          }

          // Populate nodes even if filesystem was already ready (e.g. after resetDesktopState)

          const manifest = await fetchFsManifest();

          if (manifest) {
            const currentSha = manifest.sha ?? null;
            const savedSha = await fileSystem.getManifestSha();

            if (fileSystem.isEmpty()) {
              await fileSystem.seed(manifest);
              if (currentSha) {
                await fileSystem.saveManifestSha(currentSha);
              }
            } else if (savedSha !== currentSha && currentSha !== null) {
              await fileSystem.mergeSeed(manifest);
              await fileSystem.saveManifestSha(currentSha);
            }
          }

          set({
            fsNodes: fileSystem.getAllNodes(),
            desktopFolderId: getDesktopFolderId(),
            isFsReady: true,
            launcherFolders: DEFAULT_LAUNCHER_FOLDERS,
          });

          if (!isBrowser()) {
            let customAppsData: Awaited<ReturnType<typeof fetchAppManifest>> = null;
            try {
              customAppsData = await fetchAppManifest();
              if (customAppsData?.apps?.length) {
                set({ customApps: customAppsData.apps });
                for (const app of customAppsData.apps) {
                  useCustomAppStore.getState().registerApp(app);
                }
              }

              const serverAppIds = new Set(customAppsData?.apps?.map(a => a.id) ?? []);
              const staleAppIds = get()
                .icons.filter(
                  ic =>
                    ic.appId && !APPS.find(a => a.id === ic.appId) && !serverAppIds.has(ic.appId),
                )
                .map(ic => ic.appId as string);
              if (staleAppIds.length > 0) {
                set(state => ({
                  icons: state.icons.filter(ic => ic.appId && !staleAppIds.includes(ic.appId)),
                  customApps: state.customApps.filter(a => !staleAppIds.includes(a.id)),
                }));
              }
            } catch (error) {
              console.warn('[DesktopStore] Failed to load custom apps manifest:', error);
            }
          }

          for (const appId of DESKTOP_APPS_ORDER) {
            const app = APPS.find(a => a.id === appId);
            if (!app) continue;
            if (!get().icons.some(ic => ic.appId === appId)) {
              set({
                icons: appendDesktopIcon(
                  get().icons,
                  { name: app.name, icon: app.icon, appId },
                  get().viewportHeight,
                ),
              });
            }
          }

          if (!isBrowser()) {
            const customApps = get().customApps;
            if (customApps.length) {
              for (const app of customApps) {
                if (!get().icons.some(ic => ic.appId === app.id)) {
                  set({
                    icons: appendDesktopIcon(
                      get().icons,
                      { name: app.name, icon: app.icon, appId: app.id },
                      get().viewportHeight,
                    ),
                  });
                }
              }
            }
          }

          const desktopFolderId = getDesktopFolderId();
          if (!desktopFolderId) return;
          const desktopFiles = fileSystem.getChildren(desktopFolderId);
          desktopFiles.forEach(node => {
            if (node.type !== 'file') return;
            const existingIcon = get().icons.find(ic => ic.name === node.name);
            if (existingIcon) {
              if (!existingIcon.nodeId) {
                set({
                  icons: get().icons.map(ic =>
                    ic.name === node.name ? { ...ic, nodeId: node.id } : ic,
                  ),
                });
              }
            } else {
              set({
                icons: appendDesktopIcon(
                  get().icons,
                  {
                    name: node.name,
                    icon: '📄',
                    appId: getAppIdForMime(node.mimeType),
                    nodeId: node.id,
                  } as DesktopIconInput,
                  get().viewportHeight,
                ),
              });
            }
          });

          syncDesktopIcons();
        } catch (error) {
          console.error('Failed to initialize filesystem:', error);
          set({ isFsReady: true });
        }
      },
      createFile: async (name, content, parentId, url) => {
        const file = await fileSystem.createFile(name, content, parentId, url);
        const desktopFolderId = getDesktopFolderId();
        const { icons, viewportHeight } = get();
        const newIcons =
          parentId && parentId === desktopFolderId && !icons.some(ic => ic.name === file.name)
            ? appendDesktopIcon(
                icons,
                {
                  name: file.name,
                  icon: '📄',
                  appId: getAppIdForMime(file.mimeType),
                  nodeId: file.id,
                } as DesktopIconInput,
                viewportHeight,
              )
            : icons;
        set({ fsNodes: fileSystem.getAllNodes(), icons: newIcons, lastCreatedNodeId: file.id });
        return file;
      },
      createFolder: async (name, parentId, iconName, iconColor) => {
        const folder = await fileSystem.createFolder(name, parentId, iconName, iconColor);
        const desktopFolderId = getDesktopFolderId();
        const { icons, viewportHeight } = get();
        const newIcons =
          parentId && parentId === desktopFolderId && !icons.some(ic => ic.name === folder.name)
            ? appendDesktopIcon(
                icons,
                {
                  name: folder.name,
                  icon: '📁',
                  iconName: folder.iconName,
                  iconColor: folder.iconColor,
                  appId: 'files',
                  nodeId: folder.id,
                } as DesktopIconInput,
                viewportHeight,
              )
            : icons;
        set({ fsNodes: fileSystem.getAllNodes(), icons: newIcons, lastCreatedNodeId: folder.id });
        return folder;
      },
      updateFile: async (id, content) => {
        await fileSystem.updateFile(id, content);
        set({ fsNodes: fileSystem.getAllNodes() });
        get().addNotification({
          id: generateUUID(),
          title: 'File saved',
          message: fileSystem.getNode(id)?.name ?? id,
          fcIcon: '💾',
          autoClose: 3000,
        });
      },
      deleteNode: async id => {
        const node = fileSystem.getNode(id);
        await fileSystem.delete(id);
        set({ fsNodes: fileSystem.getAllNodes() });
        if (node?.type === 'file' || node?.type === 'folder') {
          const desktopFolderId = getDesktopFolderId();
          if (node.parentId && node.parentId === desktopFolderId) {
            set(state => ({
              icons: state.icons.filter(ic => ic.name !== node.name),
            }));
          }
        }
      },
      moveNode: async (id, newParentId) => {
        await fileSystem.move(id, newParentId);
        set({ fsNodes: fileSystem.getAllNodes() });
      },
      setFsNodes: nodes => {
        set({ fsNodes: nodes });
      },
      syncIcons: () => {
        syncDesktopIcons();
      },
      clipboard: { content: [], action: null },
      copyToClipboard: nodes => {
        set({ clipboard: { content: nodes, action: 'copy' } });
      },
      cutToClipboard: nodes => {
        set({ clipboard: { content: nodes, action: 'cut' } });
      },
      clearClipboard: () => {
        set({ clipboard: { content: [], action: null } });
      },
      filesCurrentFolderId: null,
      setFilesCurrentFolderId: id => {
        set({ filesCurrentFolderId: id });
      },
      lastCreatedNodeId: null,
      setLastCreatedNodeId: (id: string | null) => {
        set({ lastCreatedNodeId: id });
      },
      pinnedApps: ['settings'],
      pinApp: (appId: string) => {
        set(state => {
          if (state.pinnedApps.includes(appId)) return state;
          return { pinnedApps: [...state.pinnedApps, appId] };
        });
      },
      unpinApp: (appId: string) => {
        set(state => ({
          pinnedApps: state.pinnedApps.filter(id => id !== appId),
        }));
      },
      contextMenu: { x: 0, y: 0, owner: null },
      openContextMenu: (x, y, owner, targetNodeId) => {
        set({ contextMenu: { x, y, owner, targetNodeId } });
      },
      closeContextMenu: () => {
        set({ contextMenu: { x: 0, y: 0, owner: null, targetNodeId: undefined } });
      },
      mergeSeed: async manifest => {
        await fileSystem.mergeSeed(manifest);
        set({ fsNodes: fileSystem.getAllNodes(), desktopFolderId: getDesktopFolderId() });
      },
      mergeDesktopApps: appIds => {
        for (const appId of appIds) {
          const app = APPS.find(a => a.id === appId);
          if (!app) continue;
          if (get().icons.some(ic => ic.appId === appId)) continue;
          set({
            icons: appendDesktopIcon(
              get().icons,
              { name: app.name, icon: app.icon, appId },
              get().viewportHeight,
            ),
          });
        }
        const desktopFolderId = getDesktopFolderId();
        if (!desktopFolderId) return;
        for (const node of fileSystem.getChildren(desktopFolderId)) {
          if (node.type !== 'file') continue;
          if (get().icons.some(ic => ic.name === node.name)) continue;
          set({
            icons: appendDesktopIcon(
              get().icons,
              {
                name: node.name,
                icon: '📄',
                appId: getAppIdForMime(node.mimeType),
                nodeId: node.id,
              } as DesktopIconInput,
              get().viewportHeight,
            ),
          });
        }
      },
      reorderDesktopApps: appIds => {
        const currentIcons = get().icons;
        const appIcons: DesktopIconEntity[] = [];
        const fileIcons: DesktopIconEntity[] = [];
        for (const icon of currentIcons) {
          if (icon.appId && !icon.nodeId) {
            appIcons.push(icon);
          } else {
            fileIcons.push(icon);
          }
        }
        const reorderedAppIcons: DesktopIconEntity[] = [];
        for (const appId of appIds) {
          const existingIndex = appIcons.findIndex(ic => ic.appId === appId);
          if (existingIndex !== -1) {
            reorderedAppIcons.push(appIcons[existingIndex]);
          }
        }
        for (const icon of appIcons) {
          if (!reorderedAppIcons.includes(icon)) {
            reorderedAppIcons.push(icon);
          }
        }
        let currentY = ICON_MARGIN;
        let currentX = ICON_MARGIN;
        const viewportHeight = get().viewportHeight;
        const rowsBeforeFileIcons = Math.max(
          1,
          Math.floor((viewportHeight - TASKBAR_HEIGHT - ICON_MARGIN) / ICON_ROW_HEIGHT),
        );
        for (let i = 0; i < reorderedAppIcons.length; i++) {
          const row = Math.floor(i / 1);
          if (row >= rowsBeforeFileIcons && row > 0) {
            currentX += ICON_COLUMN_WIDTH;
            currentY = ICON_MARGIN;
          }
          reorderedAppIcons[i] = {
            ...reorderedAppIcons[i],
            x: currentX,
            y: currentY,
          };
          currentY += ICON_ROW_HEIGHT;
        }
        const allIcons = [...reorderedAppIcons, ...fileIcons];
        set({ icons: allIcons });
      },
      notifications: [],
      addNotification: item => {
        set(state => ({
          notifications: [...state.notifications, { ...item, receivedAt: Date.now() }],
        }));
      },
      removeNotification: id => {
        set(state => ({ notifications: state.notifications.filter(n => n.id !== id) }));
      },
      viewportWidth: DEFAULT_VIEWPORT_WIDTH,
      viewportHeight: DEFAULT_VIEWPORT_HEIGHT,
      isViewportInitialized: false,
      setViewportSize: (width, height) => {
        const oldWidth = get().viewportWidth;
        const oldHeight = get().viewportHeight;
        const isInitialized = get().isViewportInitialized;
        if (oldWidth === width && oldHeight === height) return;
        set({ viewportWidth: width, viewportHeight: height });
        if (!isInitialized) {
          set({ isViewportInitialized: true });
          return;
        }
        if (oldHeight !== height) {
          const currentMaxRows = Math.max(
            1,
            Math.floor((oldHeight - ICON_MARGIN) / ICON_ROW_HEIGHT),
          );
          const newMaxRows = Math.max(1, Math.floor((height - ICON_MARGIN) / ICON_ROW_HEIGHT));
          if (currentMaxRows !== newMaxRows) {
            const icons = get().icons;
            const repositioned = icons.map((icon, index) => {
              const col = Math.floor(index / newMaxRows);
              const row = index % newMaxRows;
              return {
                ...icon,
                x: ICON_MARGIN + col * ICON_COLUMN_WIDTH,
                y: ICON_MARGIN + row * ICON_ROW_HEIGHT,
              };
            });
            set({ icons: repositioned });
          }
        }
        const isMobile = width < 768;
        const oldWindows = get().windows;
        const windows = oldWindows.map(win => {
          if (win.state !== 'normal') return win;
          if (isMobile) {
            return { ...win, x: 0, y: 0, width, height, minWidth: undefined, minHeight: undefined };
          }
          const ratioX = oldWidth > 0 ? width / oldWidth : 1;
          const ratioY = oldHeight > 0 ? height / oldHeight : 1;
          let newX = Math.round(win.x * ratioX);
          let newY = Math.round(win.y * ratioY);
          let newW = win.width;
          let newH = win.height;
          if (newW > width) newW = width;
          if (newH > height) newH = height;
          newX = Math.max(0, Math.min(newX, width - Math.min(newW, 100)));
          newY = Math.max(0, Math.min(newY, height - Math.min(newH, 40)));
          return { ...win, x: newX, y: newY, width: newW, height: newH };
        });
        for (const win of windows) {
          const old = oldWindows.find(w => w.id === win.id);
          if (!old || old.x !== win.x || old.y !== win.y) {
            windowManager.move(win.id, win.x, win.y);
          }
          if (!old || old.width !== win.width || old.height !== win.height) {
            windowManager.resize(win.id, win.width, win.height);
          }
        }
        set({ windows });
      },
      desktopSortMode: 'default' as DesktopSortMode,
      filesSortMode: 'default' as DesktopSortMode,
      setDesktopSortMode: mode => {
        set({ desktopSortMode: mode });
        const icons = get().icons;
        const sorted = sortDesktopIconsByMode(icons, mode);
        const vh = get().viewportHeight;
        set({
          icons: sorted.map((icon, i) => ({
            ...icon,
            ...calculateSlotByIndex(i, vh),
          })),
        });
      },
      setFilesSortMode: mode => {
        set({ filesSortMode: mode });
      },
      launcherFolders: DEFAULT_LAUNCHER_FOLDERS,
      setLauncherFolders: folders => {
        set({ launcherFolders: folders });
      },
      createLauncherFolder: input => {
        const folder = createLauncherFolder(input);
        set(state => ({
          launcherFolders: [...state.launcherFolders, folder].sort((a, b) => a.order - b.order),
        }));
        return folder;
      },
      updateLauncherFolder: (id, updates) => {
        set(state => ({
          launcherFolders: state.launcherFolders.map(f =>
            f.id === id ? updateFolder(f, updates) : f,
          ),
        }));
      },
      deleteLauncherFolder: id => {
        set(state => ({
          launcherFolders: state.launcherFolders.filter(f => f.id !== id || f.isPredefined),
        }));
      },
      moveLauncherFolder: (id, newOrder) => {
        set(state => ({
          launcherFolders: state.launcherFolders
            .map(f => (f.id === id ? { ...f, order: newOrder } : f))
            .sort((a, b) => a.order - b.order),
        }));
      },
      addAppToFolder: (appId, folderId) => {
        set(state => ({
          launcherFolders: state.launcherFolders.map(f =>
            f.id === folderId && !f.appIds.includes(appId)
              ? { ...f, appIds: [...f.appIds, appId] }
              : f,
          ),
        }));
      },
      removeAppFromFolder: (appId, folderId) => {
        set(state => ({
          launcherFolders: state.launcherFolders.map(f =>
            f.id === folderId ? { ...f, appIds: f.appIds.filter(id => id !== appId) } : f,
          ),
        }));
      },
      customApps: [],
      setCustomApps: apps => {
        set({ customApps: apps });
      },
      handleCustomAppRegistered: (manifest: CustomAppManifest) => {
        set(state => {
          const exists = state.customApps.some(a => a.id === manifest.id);
          return {
            customApps: exists
              ? state.customApps.map(a => (a.id === manifest.id ? manifest : a))
              : [...state.customApps, manifest],
          };
        });
        const existingIcon = get().icons.find(ic => ic.appId === manifest.id);
        if (!existingIcon) {
          set(state => ({
            icons: appendDesktopIcon(
              state.icons,
              {
                name: manifest.name,
                icon: manifest.icon || 'FcDataSheet',
                appId: manifest.id,
              } as DesktopIconInput,
              state.viewportHeight,
            ),
          }));
        }
      },
      handleCustomAppUnregistered: (appId: string) => {
        set(state => ({
          customApps: state.customApps.filter(a => a.id !== appId),
        }));
        set(state => ({
          icons: state.icons.filter(ic => ic.appId !== appId),
        }));
        get()
          .windows.filter(w => w.content === appId)
          .forEach(w => get().closeWindow(w.id));
        useCustomAppStore.getState().clearApp(appId);
      },
      pendingFsDrop: null,
      setPendingFsDrop: drop => set({ pendingFsDrop: drop }),
      updateWindowContentData: (windowId, contentData) => {
        set(state => ({
          windows: state.windows.map(w =>
            w.id === windowId ? { ...w, contentData: { ...w.contentData, ...contentData } } : w,
          ),
        }));
      },
      copyNode: async (id, newParentId) => {
        const node = fileSystem.getNode(id);
        if (!node || node.type !== 'file') return;
        const f = node as FileNode;
        const ext = f.name.lastIndexOf('.') > 0 ? f.name.slice(f.name.lastIndexOf('.')) : '';
        const base = f.name.slice(0, f.name.length - ext.length);
        const content = await resolveFileContent(f, fileSystem);
        await fileSystem.createFile(`${base} (copia)${ext}`, content, newParentId, f.url);
        set({ fsNodes: fileSystem.getAllNodes() });
      },
    }),
    {
      name: 'fde-desktop',
      storage: createUserScopedStorage(),
      partialize: state => ({
        windows: state.windows,
        icons: state.icons,
        customApps: state.customApps,
        desktopSortMode: state.desktopSortMode,
        filesSortMode: state.filesSortMode,
        launcherFolders: state.launcherFolders,
        pinnedApps: state.pinnedApps,
        viewportWidth: state.viewportWidth,
        viewportHeight: state.viewportHeight,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<DesktopState>;
        // In development, don't restore ink-chat window (it's under active development)
        const TRANSIENT_WINDOWS = import.meta.env.DEV ? ['createItem', 'ink-chat'] : ['createItem'];
        const mergedWindows = (p.windows ?? [])
          .filter(w => !TRANSIENT_WINDOWS.includes(w.content))
          .map(w => {
            const app = APPS.find(a => a.id === w.content);
            const customApp = (p.customApps ?? current.customApps)?.find(a => a.id === w.content);
            return {
              ...w,
              icon: w.icon ?? app?.icon ?? customApp?.icon,
              fcIcon: w.fcIcon ?? app?.fcIcon,
              iconUrl: w.iconUrl ?? app?.iconUrl,
              iconColor: app?.iconColor,
              canMaximize: app?.canMaximize ?? customApp?.window?.canMaximize,
              minWidth:
                app?.minWidth === false || customApp?.window?.minWidth === false
                  ? undefined
                  : (app?.minWidth ??
                    customApp?.window?.minWidth ??
                    DEFAULT_WINDOW_DIMENSIONS.minWidth),
              minHeight:
                app?.minHeight === false || customApp?.window?.minHeight === false
                  ? undefined
                  : (app?.minHeight ??
                    customApp?.window?.minHeight ??
                    DEFAULT_WINDOW_DIMENSIONS.minHeight),
            };
          });
        windowManager.loadWindows(mergedWindows);
        const predefinedIds = new Set(DEFAULT_LAUNCHER_FOLDERS.map(f => f.id));
        const customFolders = (p.launcherFolders ?? []).filter(f => !predefinedIds.has(f.id));
        const mergedLauncherFolders = [...DEFAULT_LAUNCHER_FOLDERS, ...customFolders].sort(
          (a, b) => a.order - b.order,
        );
        const hasPersistedViewport = p.viewportWidth != null && p.viewportHeight != null;
        return {
          ...current,
          ...p,
          windows: mergedWindows,
          launcherFolders: mergedLauncherFolders,
          viewportWidth: p.viewportWidth ?? current.viewportWidth,
          viewportHeight: p.viewportHeight ?? current.viewportHeight,
          isViewportInitialized: hasPersistedViewport ? true : current.isViewportInitialized,
        };
      },
    },
  ),
);

// Track unsubscribe to prevent subscription leak on HMR
let unsubDesktopState: (() => void) | null = null;

if (typeof window !== 'undefined') {
  if (unsubDesktopState) {
    (unsubDesktopState as () => void)();
  }
  (window as unknown as { __DESKTOP_STATE__: unknown }).__DESKTOP_STATE__ =
    useDesktopStore.getState();
  // eslint-disable-next-line no-useless-assignment -- HMR: stores unsub ref for next module re-execution
  unsubDesktopState = useDesktopStore.subscribe(state => {
    (window as unknown as { __DESKTOP_STATE__: unknown }).__DESKTOP_STATE__ = state;
  });
}
