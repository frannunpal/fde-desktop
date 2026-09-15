export type { AppEntry } from './IAppEntry';
export type {
  WindowContentProps,
  AppComponent,
  MenuBarBuilder,
  MenuBarComponentProps,
  MenuBarComponent,
  AppRegistration,
} from './IWindowContentProps';
export type { WindowEntity } from './WindowEntity';
export type { AppMenuElement, MenuItem } from './IAppMenuElement';
export type { FileSystemNode } from './FileSystemNode';
export type { FileNode } from './FileNode';
export type { FolderNode } from './FolderNode';
export type { IFileSystem, FsManifest, FsManifestFile } from './IFileSystem';
export type { DesktopIconEntity } from './IDesktopIcon';
export type { MenuPosition } from './IMenuPosition';
export type { CreateFolderOptions } from './CreateFolderOptions';
export type {
  DesktopState,
  NotificationItem,
  TrayNotification,
  ClipboardState,
  ClipboardAction,
  DesktopSortMode,
} from './IDesktopState';
export type { CustomAppState, MountedAppState } from './ICustomAppStore';
export type { ISettingsState, CustomThemeColors, SupportedLanguage } from './ISettingsState';
export type { IWindowManager } from './IWindowManager';
export type {
  ThemeMode,
  Theme,
  WindowTheme,
  TaskbarTheme,
  DesktopTheme,
  FdeTheme,
  PartialFdeTheme,
  IThemeProvider,
  FdeSkin,
  WindowControlProps,
  MaximizeControlProps,
  WindowControlsOverride,
  WindowControlStyle,
} from './IThemeProvider';
export type {
  WindowProps,
  DesktopIconProps,
  DesktopContextMenuProps,
  LauncherProps,
  DesktopAreaProps,
  TaskbarContextMenuProps,
} from './IComponentProps';

export type { FileIconProps } from './IFileIconProps';
