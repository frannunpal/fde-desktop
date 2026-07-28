import type { ReactNode, MouseEvent } from 'react';
import type { WindowEntity } from './WindowEntity';
import type { DesktopIconEntity } from './IDesktopIcon';
import type { MenuPosition } from './IMenuPosition';
import type { AppMenuElement } from './IAppMenuElement';

export interface WindowProps {
  window: WindowEntity;
  menuBar?: AppMenuElement[];
  children?: ReactNode;
  closeInterceptor?: () => boolean;
}

export interface DesktopIconProps {
  icon: DesktopIconEntity;
  onDoubleClick: (appId: string, nodeId?: string) => void;
  onContextMenu: (e: React.MouseEvent, nodeId: string) => void;
}

export interface DesktopContextMenuProps {
  opened: boolean;
  position: MenuPosition;
  onClose: () => void;
  onOpenApp: (appId: string, contentData?: Record<string, unknown>) => void;
  onToggleTheme: () => void;
}

export interface LauncherProps {
  fcIcon?: string;
  onContextMenu?: (e: React.MouseEvent) => void;
}

export interface DesktopAreaProps {
  children?: ReactNode;
  onContextMenu?: (e: MouseEvent<HTMLDivElement>) => void;
}

export interface TaskbarContextMenuProps {
  windowMenuOpened: boolean;
  panelMenuOpened: boolean;
  launcherMenuOpened: boolean;
  menuPosition: MenuPosition;
  targetWindowId: string | null;
  targetWindowState: string | null;
  onCloseWindow: (id: string) => void;
  onMinimizeWindow: (id: string) => void;
  onMaximizeWindow: (id: string) => void;
  onRestoreWindow: (id: string) => void;
  onClose: () => void;
}
