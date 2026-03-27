import type { WindowInput } from '@/Shared/Types/WindowTypes';
import type { WindowEntity } from '@/Shared/Interfaces/WindowEntity';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { FileNode } from './FileNode';
import type { FolderNode } from './FolderNode';
import type { DesktopIconInput } from '@/Shared/Types/DesktopIconTypes';
import type { DesktopIconEntity } from '@/Shared/Interfaces/IDesktopIcon';
import type { FsManifest } from '@/Shared/Interfaces/IFileSystem';
import type { DesktopSortMode } from '@/Shared/Utils/sortNodes';
import type { LauncherFolder, LauncherFolderInput } from '@domain/Entities/LauncherFolder';
import type { DynamicAppManifest } from '@shared/Constants/dynamicApps';

export type ClipboardAction = 'copy' | 'cut' | null;

export interface ClipboardState {
  content: FSNode[];
  action: ClipboardAction;
}

export interface DesktopState {
  // Window slice
  windows: WindowEntity[];
  openWindow: (input: WindowInput) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, width: number, height: number) => void;

  // Desktop icons slice
  icons: DesktopIconEntity[];
  addIcon: (input: DesktopIconInput) => void;
  removeIcon: (id: string) => void;

  // FileSystem slice
  fsNodes: FSNode[];
  desktopFolderId: string | null;
  isFsReady: boolean;
  createFile: (name: string, content: string, parentId: string | null, url?: string) => FileNode;
  createFileAsync: (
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
  ) => FolderNode;
  createFolderAsync: (
    name: string,
    parentId: string | null,
    iconName?: string,
    iconColor?: string,
  ) => Promise<FolderNode>;
  initFs: () => Promise<void>;
  updateFile: (id: string, content: string) => void;
  deleteNode: (id: string) => void;
  moveNode: (id: string, newParentId: string | null) => void;
  setFsNodes: (nodes: FSNode[]) => void;
  syncIcons: () => void;

  // Clipboard slice
  clipboard: ClipboardState;
  copyToClipboard: (nodes: FSNode[]) => void;
  cutToClipboard: (nodes: FSNode[]) => void;
  clearClipboard: () => void;

  // Context menu slice
  contextMenu: { x: number; y: number; owner: string | null; targetNodeId?: string };
  openContextMenu: (x: number, y: number, owner: string, targetNodeId?: string) => void;
  closeContextMenu: () => void;

  // Files app slice
  filesCurrentFolderId: string | null;
  setFilesCurrentFolderId: (id: string | null) => void;

  // Update slice
  mergeSeed: (manifest: FsManifest) => Promise<void>;
  mergeDesktopApps: (appIds: readonly string[]) => void;
  reorderDesktopApps: (appIds: readonly string[]) => void;

  // Notifications slice
  notifications: NotificationItem[];
  addNotification: (item: NotificationItem) => void;
  removeNotification: (id: string) => void;

  // Viewport slice
  viewportWidth: number;
  viewportHeight: number;
  isViewportInitialized: boolean;
  setViewportSize: (width: number, height: number) => void;

  // Sort slice
  desktopSortMode: DesktopSortMode;
  filesSortMode: DesktopSortMode;
  setDesktopSortMode: (mode: DesktopSortMode) => void;
  setFilesSortMode: (mode: DesktopSortMode) => void;

  // Launcher folders slice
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

  // Dynamic apps slice
  dynamicApps: DynamicAppManifest[];
  setDynamicApps: (apps: DynamicAppManifest[]) => void;
  handleDynamicAppRegistered: (manifest: DynamicAppManifest) => void;
  handleDynamicAppUnregistered: (appId: string) => void;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  onClose?: () => void;
  fcIcon?: string;
}
