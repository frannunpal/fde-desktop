import { useState, useCallback } from 'react';
import type { MenuPosition } from '@/Shared/Interfaces/IMenuPosition';

export type TaskbarMenuType = 'window' | 'panel' | 'launcher' | null;

interface TaskbarMenuState {
  activeMenu: TaskbarMenuType;
  position: MenuPosition;
  targetWindowId: string | null;
}

interface UseTaskbarContextMenuReturn {
  activeMenu: TaskbarMenuType;
  position: MenuPosition;
  targetWindowId: string | null;
  windowMenuOpened: boolean;
  panelMenuOpened: boolean;
  launcherMenuOpened: boolean;
  openWindowMenu: (e: React.MouseEvent, windowId: string) => void;
  openPanelMenu: (e: React.MouseEvent) => void;
  openLauncherMenu: (e: React.MouseEvent) => void;
  closeMenu: () => void;
}

const DEFAULT_OFFSET_Y = -8;
const LAUNCHER_OFFSET_Y = 0;

export const useTaskbarContextMenu = (): UseTaskbarContextMenuReturn => {
  const [state, setState] = useState<TaskbarMenuState>({
    activeMenu: null,
    position: { x: 0, y: 0 },
    targetWindowId: null,
  });

  const openWindowMenu = useCallback((e: React.MouseEvent, windowId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setState({
      activeMenu: 'window',
      position: { x: e.clientX, y: e.clientY + DEFAULT_OFFSET_Y },
      targetWindowId: windowId,
    });
  }, []);

  const openPanelMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setState({
      activeMenu: 'panel',
      position: { x: e.clientX, y: e.clientY + DEFAULT_OFFSET_Y },
      targetWindowId: null,
    });
  }, []);

  const openLauncherMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setState({
      activeMenu: 'launcher',
      position: { x: e.clientX, y: e.clientY + LAUNCHER_OFFSET_Y },
      targetWindowId: null,
    });
  }, []);

  const closeMenu = useCallback(() => {
    setState(prev => ({ ...prev, activeMenu: null }));
  }, []);

  return {
    activeMenu: state.activeMenu,
    position: state.position,
    targetWindowId: state.targetWindowId,
    windowMenuOpened: state.activeMenu === 'window',
    panelMenuOpened: state.activeMenu === 'panel',
    launcherMenuOpened: state.activeMenu === 'launcher',
    openWindowMenu,
    openPanelMenu,
    openLauncherMenu,
    closeMenu,
  };
};
