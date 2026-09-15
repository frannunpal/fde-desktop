import type { WindowInput } from '../types';
import type { WindowEntity } from './WindowEntity';
import type { FSNode } from '../types';
import type { FileNode } from './FileNode';
import type { FolderNode } from './FolderNode';
import type { DesktopIconInput } from '../types';
import type { DesktopIconEntity } from './IDesktopIcon';
import type { FsManifest } from './IFileSystem';
import type { LauncherFolder, LauncherFolderInput } from '../domain';
import type { CustomAppManifest } from '../constants/customApps';

export type ClipboardAction = 'copy' | 'cut' | null;

export interface ClipboardState {
  content: FSNode[];
  action: ClipboardAction;
}

export type DesktopSortMode = 'default' | 'name-asc' | 'name-desc' | 'type';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  onClose?: () => void;
  /** Callback when user clicks the notification body (not the close button) */
  onClick?: () => void;
  fcIcon?: string;
  /** Auto-close timeout in milliseconds. If set, notification will dismiss automatically */
  autoClose?: number;
}

/**
 * A notification held in the tray. `addNotification` stamps `receivedAt` as the item
 * enters the store, so consumers read the arrival time instead of inferring it during
 * render (which would be an impure read).
 */
export interface TrayNotification extends NotificationItem {
  receivedAt: number;
}

export interface DesktopState {
  windows: WindowEntity[];
  openWindow: (input: WindowInput) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, width: number, height: number) => void;

  icons: DesktopIconEntity[];
  addIcon: (input: DesktopIconInput) => void;
  removeIcon: (id: string) => void;
  selectedIconId: string | null;
  selectIcon: (id: string | null) => void;

  fsNodes: FSNode[];
  desktopFolderId: string | null;
  isFsReady: boolean;
  createFile: (
    name: string,
    content: string,
    parentId: string | null,
    url?: string,
  ) => Promise<FileNode>;
  createFolder: (
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ) => Promise<FolderNode>;
  initFs: (userId?: string) => Promise<void>;
  updateFile: (id: string, content: string) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  moveNode: (id: string, newParentId: string | null) => Promise<void>;
  setFsNodes: (nodes: FSNode[]) => void;
  syncIcons: () => void;

  clipboard: ClipboardState;
  copyToClipboard: (nodes: FSNode[]) => void;
  cutToClipboard: (nodes: FSNode[]) => void;
  clearClipboard: () => void;

  contextMenu: { x: number; y: number; owner: string | null; targetNodeId?: string };
  openContextMenu: (x: number, y: number, owner: string, targetNodeId?: string) => void;
  closeContextMenu: () => void;

  filesCurrentFolderId: string | null;
  setFilesCurrentFolderId: (id: string | null) => void;

  mergeSeed: (manifest: FsManifest) => Promise<void>;
  mergeDesktopApps: (appIds: readonly string[]) => void;
  reorderDesktopApps: (appIds: readonly string[]) => void;

  notifications: TrayNotification[];
  addNotification: (item: NotificationItem) => void;
  removeNotification: (id: string) => void;

  viewportWidth: number;
  viewportHeight: number;
  isViewportInitialized: boolean;
  setViewportSize: (width: number, height: number) => void;

  desktopSortMode: DesktopSortMode;
  filesSortMode: DesktopSortMode;
  setDesktopSortMode: (mode: DesktopSortMode) => void;
  setFilesSortMode: (mode: DesktopSortMode) => void;

  launcherFolders: LauncherFolder[];
  setLauncherFolders: (folders: LauncherFolder[]) => void;
  createLauncherFolder: (input: LauncherFolderInput) => LauncherFolder;
  updateLauncherFolder: (
    id: string,
    updates: Partial<Omit<LauncherFolder, 'id' | 'isPredefined'>>,
  ) => void;
  deleteLauncherFolder: (id: string) => void;
  moveLauncherFolder: (id: string, newOrder: number) => void;
  addAppToFolder: (appId: string, folderId: string) => void;
  removeAppFromFolder: (appId: string, folderId: string) => void;

  customApps: CustomAppManifest[];
  setCustomApps: (apps: CustomAppManifest[]) => void;
  handleCustomAppRegistered: (manifest: CustomAppManifest) => void;
  handleCustomAppUnregistered: (appId: string) => void;

  pendingFsDrop: {
    nodeId: string;
    targetFolderId: string;
    position: { x: number; y: number };
  } | null;
  setPendingFsDrop: (
    drop: { nodeId: string; targetFolderId: string; position: { x: number; y: number } } | null,
  ) => void;
  copyNode: (id: string, newParentId: string | null) => Promise<void>;
  updateWindowContentData: (windowId: string, contentData: Record<string, unknown>) => void;
  lastCreatedNodeId: string | null;
  setLastCreatedNodeId: (id: string | null) => void;

  pinnedApps: string[];
  pinApp: (appId: string) => void;
  unpinApp: (appId: string) => void;
}
