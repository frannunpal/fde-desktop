import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { WindowManagerAdapter } from '@infrastructure/Adapters/WindowManagerAdapter';
import { IndexedDBFileSystem } from '@infrastructure/Adapters/IndexedDBFileSystem';
import { DockerFileSystemAdapter } from '@infrastructure/Adapters/DockerFileSystemAdapter';
import { isDocker, isBrowser } from '@shared/Utils/getRuntime';
import { createDesktopIcon } from '@domain/Entities/DesktopIcon';
import {
  createLauncherFolder,
  updateLauncherFolder as updateFolder,
} from '@domain/Entities/LauncherFolder';
import { DEFAULT_LAUNCHER_FOLDERS } from '@shared/Constants/launcherFolders';
import { fetchAppManifest, type CustomAppManifest } from '@shared/Constants/customApps';
import type { DesktopState, NotificationItem } from '@/Shared/Interfaces/IDesktopState';
import type { DesktopSortMode } from '@/Shared/Utils/sortNodes';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import { sortDesktopIconsByMode } from '@/Shared/Utils/sortNodes';
import { APPS, DEFAULT_WINDOW_DIMENSIONS, DESKTOP_APPS_ORDER } from '@shared/Constants/apps';
import { getAppIdForMime } from '@/Shared/Utils/getAppIdForMime';
import { sortDesktopIcons } from '@/Shared/Utils/sortNodes';
import { useCustomAppStore } from './customAppStore';
import { resolveUrl } from '@/Shared/Utils/getBaseUrl';
import {
  ICON_COLUMN_WIDTH,
  ICON_ROW_HEIGHT,
  ICON_MARGIN,
  DEFAULT_VIEWPORT_WIDTH,
  DEFAULT_VIEWPORT_HEIGHT,
  TASKBAR_HEIGHT,
} from '@/Shared/Constants/layout';

// ─── Adapters (singleton, not persisted) ────────────────────────────────────
const windowManager = new WindowManagerAdapter();

// Factory to create the appropriate filesystem adapter based on runtime
function createFileSystemAdapter() {
  if (isDocker()) {
    console.log('[FileSystem] Using DockerFileSystemAdapter');
    return new DockerFileSystemAdapter();
  }
  console.log('[FileSystem] Using IndexedDBFileSystem');
  return new IndexedDBFileSystem();
}

export const fileSystem = createFileSystemAdapter();
export const clearFileSystem = async () => {
  await fileSystem.clearAll();
};
/** Sync reset for tests — clears in-memory state immediately, async DB flush follows. */
export const resetFileSystem = () => {
  fileSystem.clearAll().catch(() => {});
};
export const resetWindowManager = () => windowManager.reset();

/**
 * Resolves a file URL to its text content.
 * Handles idb:// (blob stored in IndexedDB), http(s)://, and relative paths.
 * @param url - The URL to resolve
 * @param signal - Optional AbortSignal for cancellation
 */
export async function resolveFileUrl(url: string, signal?: AbortSignal): Promise<string> {
  if (url.startsWith('idb://')) {
    const blob = await fileSystem.getBlob(url);
    return blob ? blob.text() : '';
  }
  // If URL already starts with http or /, use it directly
  // Prepending BASE_URL to a root-relative URL would create // which becomes a protocol-relative URL
  const src =
    url.startsWith('http') || url.startsWith('/')
      ? url
      : `${import.meta.env.BASE_URL as string}${url}`;
  const res = await fetch(src, { signal });
  return res.ok ? res.text() : '';
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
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

// Sync desktop icons with the filesystem's Desktop folder — single batched setState
const syncDesktopIcons = () => {
  const desktopFolderId = getDesktopFolderId();
  if (!desktopFolderId || !fileSystem.isReady()) return;

  const desktopChildren = fileSystem.getChildren(desktopFolderId);
  const desktopNodeIds = new Set(desktopChildren.map(n => n.id));
  const desktopNodeNames = new Set(desktopChildren.map(n => n.name));
  const { icons, viewportHeight } = useDesktopStore.getState();

  // Remove stale icons (nodeId-bearing icons whose node left Desktop)
  let updated = icons.filter(
    ic => !ic.nodeId || desktopNodeIds.has(ic.nodeId) || desktopNodeNames.has(ic.name),
  );

  // Add missing icons and fix stale nodeIds in one pass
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
      // Fix stale nodeId from persisted icons
      updated = updated.map(ic => (ic.name === node.name ? { ...ic, nodeId: node.id } : ic));
    }
  }

  const sorted = sortDesktopIcons(updated);
  useDesktopStore.setState({
    icons: sorted.map((icon, i) => ({ ...icon, ...calculateSlotByIndex(i, viewportHeight) })),
  });
};

// ─── Store ───────────────────────────────────────────────────────────────────
export const useDesktopStore = create<DesktopState>()(
  persist(
    (set, get) => ({
      // ── Windows ────────────────────────────────────────────────────────────
      windows: [],

      openWindow: input => {
        const window = windowManager.open(input);
        set(state => ({ windows: [...state.windows, window] }));
      },

      closeWindow: id => {
        windowManager.close(id);
        set(state => ({ windows: state.windows.filter(w => w.id !== id) }));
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

      // ── Desktop icons ───────────────────────────────────────────────────────
      icons: [],

      addIcon: input => {
        const icon = createDesktopIcon(input);
        set(state => ({ icons: [...state.icons, icon] }));
      },

      removeIcon: id => {
        set(state => ({ icons: state.icons.filter(i => i.id !== id) }));
      },

      // ── FileSystem ──────────────────────────────────────────────────────────
      fsNodes: [],
      desktopFolderId: null,
      isFsReady: false,

      initFs: async () => {
        try {
          // In Docker mode the filesystem is a singleton that persists across reloads;
          // reinitialize to get fresh data from the server.
          if (fileSystem.isReady() && fileSystem.reinitialize) {
            await fileSystem.reinitialize();
          } else if (!fileSystem.isReady()) {
            await fileSystem.initialize();
          }

          type FsManifestWithSha = {
            folders: string[];
            files: { name: string; folder: string; mimeType: string; url: string }[];
            sha?: string;
          };

          const manifest = (await fetch(resolveUrl('fs-manifest.json')).then(r =>
            r.json(),
          )) as FsManifestWithSha;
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

          set({
            fsNodes: fileSystem.getAllNodes(),
            desktopFolderId: getDesktopFolderId(),
            isFsReady: true,
          });

          // Load custom apps manifest (Docker only — not available on static web hosts)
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

              // Prune stale custom app icons (apps no longer in the manifest)
              const serverAppIds = new Set(customAppsData?.apps?.map(a => a.id) ?? []);
              const staleAppIds = get()
                .icons.filter(
                  ic =>
                    ic.appId && !APPS.find(a => a.id === ic.appId) && !serverAppIds.has(ic.appId),
                )
                .map(ic => ic.appId!);
              if (staleAppIds.length > 0) {
                set(state => ({
                  icons: state.icons.filter(ic => !staleAppIds.includes(ic.appId!)),
                  customApps: state.customApps.filter(a => !staleAppIds.includes(a.id)),
                }));
              }
            } catch (error) {
              console.warn('[DesktopStore] Failed to load custom apps manifest:', error);
            }
          }

          // Seed app icons first so file icons don't overlap them (reverse alphabetical order)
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

          // Add custom app icons to desktop (Docker only)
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

          // Sync Desktop/ files to desktop icons
          const desktopFolderId = getDesktopFolderId();
          if (!desktopFolderId) return;
          const desktopFiles = fileSystem.getChildren(desktopFolderId);
          desktopFiles.forEach(node => {
            if (node.type !== 'file') return;
            const existingIcon = get().icons.find(ic => ic.name === node.name);
            if (existingIcon) {
              // Backfill nodeId for icons persisted before nodeId was introduced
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
                  },
                  get().viewportHeight,
                ),
              });
            }
          });

          syncDesktopIcons();
        } catch (error) {
          console.error('Failed to initialize filesystem:', error);
          set({ isFsReady: true }); // Allow app to continue even on error
        }
      },

      createFile: async (name: string, content: string, parentId: string | null, url?: string) => {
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
                },
                viewportHeight,
              )
            : icons;
        set({ fsNodes: fileSystem.getAllNodes(), icons: newIcons });
        return file;
      },

      createFolder: async (
        name: string,
        parentId: string | null,
        iconName?: string,
        iconColor?: string,
      ) => {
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
                },
                viewportHeight,
              )
            : icons;
        set({ fsNodes: fileSystem.getAllNodes(), icons: newIcons });
        return folder;
      },

      updateFile: async (id: string, content: string) => {
        await fileSystem.updateFile(id, content);
        set({ fsNodes: fileSystem.getAllNodes() });
      },

      deleteNode: async (id: string) => {
        const node = fileSystem.getNode(id);
        await fileSystem.delete(id);
        set({ fsNodes: fileSystem.getAllNodes() });

        // Remove desktop icon if deleted node was in Desktop/
        if (node?.type === 'file' || node?.type === 'folder') {
          const desktopFolderId = getDesktopFolderId();
          if (node.parentId && node.parentId === desktopFolderId) {
            set(state => ({
              icons: state.icons.filter(ic => ic.name !== node.name),
            }));
          }
        }
      },

      moveNode: async (id: string, newParentId: string | null) => {
        await fileSystem.move(id, newParentId);
        set({ fsNodes: fileSystem.getAllNodes() });
      },

      setFsNodes: (nodes: FSNode[]) => {
        set({ fsNodes: nodes });
      },

      syncIcons: () => {
        syncDesktopIcons();
      },

      // ── Clipboard ────────────────────────────────────────────────────────────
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

      // ── Files app ───────────────────────────────────────────────────────────
      filesCurrentFolderId: null,

      setFilesCurrentFolderId: id => {
        set({ filesCurrentFolderId: id });
      },

      // ── Context menu ────────────────────────────────────────────────────────
      contextMenu: { x: 0, y: 0, owner: null },

      openContextMenu: (x, y, owner, targetNodeId) => {
        set({ contextMenu: { x, y, owner, targetNodeId } });
      },

      closeContextMenu: () => {
        set({ contextMenu: { x: 0, y: 0, owner: null, targetNodeId: undefined } });
      },

      // ── Update ──────────────────────────────────────────────────────────────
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
              },
              get().viewportHeight,
            ),
          });
        }
      },

      reorderDesktopApps: appIds => {
        const currentIcons = get().icons;
        type IconEntity = ReturnType<typeof createDesktopIcon>;
        const appIcons: IconEntity[] = [];
        const fileIcons: IconEntity[] = [];

        for (const icon of currentIcons) {
          if (icon.appId && !icon.nodeId) {
            appIcons.push(icon);
          } else {
            fileIcons.push(icon);
          }
        }

        const reorderedAppIcons: IconEntity[] = [];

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

      // ── Notifications ────────────────────────────────────────────────────────
      notifications: [] as NotificationItem[],

      addNotification: item => {
        set(state => ({ notifications: [...state.notifications, item] }));
      },

      removeNotification: id => {
        set(state => ({ notifications: state.notifications.filter(n => n.id !== id) }));
      },

      // ── Viewport ────────────────────────────────────────────────────────────
      viewportWidth: DEFAULT_VIEWPORT_WIDTH,
      viewportHeight: DEFAULT_VIEWPORT_HEIGHT,
      isViewportInitialized: false,

      setViewportSize: (width, height) => {
        const oldWidth = get().viewportWidth;
        const oldHeight = get().viewportHeight;
        const isInitialized = get().isViewportInitialized;

        if (oldWidth === width && oldHeight === height) return;

        set({ viewportWidth: width, viewportHeight: height });

        // First time: just mark as initialized, don't reposition anything
        if (!isInitialized) {
          set({ isViewportInitialized: true });
          return;
        }

        // ── Recalculate icon positions if the number of rows changed ──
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

        // ── Reposition windows to fit new viewport ──
        const isMobile = width < 768;
        const windows = get().windows.map(win => {
          if (win.state !== 'normal') return win;

          if (isMobile) {
            return {
              ...win,
              x: 0,
              y: 0,
              width,
              height,
              minWidth: undefined,
              minHeight: undefined,
            };
          }

          // Proportional repositioning
          const ratioX = oldWidth > 0 ? width / oldWidth : 1;
          const ratioY = oldHeight > 0 ? height / oldHeight : 1;
          let newX = Math.round(win.x * ratioX);
          let newY = Math.round(win.y * ratioY);
          let newW = win.width;
          let newH = win.height;

          // Clamp size to viewport
          if (newW > width) newW = width;
          if (newH > height) newH = height;

          // Clamp position so window stays visible (at least 100px wide / 40px tall visible)
          newX = Math.max(0, Math.min(newX, width - Math.min(newW, 100)));
          newY = Math.max(0, Math.min(newY, height - Math.min(newH, 40)));

          return { ...win, x: newX, y: newY, width: newW, height: newH };
        });

        // Sync WindowManager with new positions
        for (const win of windows) {
          windowManager.move(win.id, win.x, win.y);
          windowManager.resize(win.id, win.width, win.height);
        }
        set({ windows });
      },

      // ── Sort ────────────────────────────────────────────────────────────────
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

      // ── Launcher folders ─────────────────────────────────────────────────────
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

      // ── Custom apps ───────────────────────────────────────────────────────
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
              },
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
    }),
    {
      name: 'fde-desktop',
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({
        windows: state.windows,
        icons: state.icons,
        customApps: state.customApps,
        desktopSortMode: state.desktopSortMode,
        filesSortMode: state.filesSortMode,
        launcherFolders: state.launcherFolders,
        viewportWidth: state.viewportWidth,
        viewportHeight: state.viewportHeight,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<DesktopState>;
        const TRANSIENT_WINDOWS = ['createItem'];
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

        // Merge launcher folders: ensure predefined folders are always present
        const predefinedIds = new Set(DEFAULT_LAUNCHER_FOLDERS.map(f => f.id));
        const customFolders = (p.launcherFolders ?? []).filter(f => !predefinedIds.has(f.id));
        const mergedLauncherFolders = [...DEFAULT_LAUNCHER_FOLDERS, ...customFolders].sort(
          (a, b) => a.order - b.order,
        );

        // Viewport: mark as initialized if we have persisted values
        const hasPersistedViewport = p.viewportWidth != null && p.viewportHeight != null;

        return {
          ...current,
          ...p,
          windows: mergedWindows,
          launcherFolders: mergedLauncherFolders,
          // Use persisted viewport or defaults, mark initialized if we have persisted values
          viewportWidth: p.viewportWidth ?? current.viewportWidth,
          viewportHeight: p.viewportHeight ?? current.viewportHeight,
          isViewportInitialized: hasPersistedViewport ? true : current.isViewportInitialized,
        };
      },
    },
  ),
);

// Expose state for E2E testing
if (typeof window !== 'undefined') {
  (window as unknown as { __DESKTOP_STATE__: unknown }).__DESKTOP_STATE__ =
    useDesktopStore.getState();

  useDesktopStore.subscribe(state => {
    (window as unknown as { __DESKTOP_STATE__: unknown }).__DESKTOP_STATE__ = state;
  });
}
