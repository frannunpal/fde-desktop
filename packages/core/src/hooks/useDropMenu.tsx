import { useState, useCallback, useMemo, type ReactNode } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import { buildPath } from '../utils/buildBreadcrumbs';
import DropFileMenu from '../components/Shared/DropFileMenu/DropFileMenu';

export interface DropMenuState {
  nodeId: string;
  targetFolderId: string | null;
  position: { x: number; y: number };
}

export interface UseDropMenuOptions {
  desktopMode?: boolean;
}

export interface UseDropMenuReturn {
  showDropMenu: (params: DropMenuState) => void;
  hideDropMenu: () => void;
  DropMenuElement: ReactNode;
}

export function useDropMenu(options: UseDropMenuOptions = {}): UseDropMenuReturn {
  const { desktopMode = false } = options;
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const [dropMenu, setDropMenu] = useState<DropMenuState | null>(null);

  const showDropMenu = useCallback((params: DropMenuState) => {
    setDropMenu(params);
  }, []);

  const hideDropMenu = useCallback(() => {
    setDropMenu(null);
  }, []);

  const DropMenuElement = useMemo(() => {
    if (!dropMenu) return null;

    const node = fsNodes.find(n => n.id === dropMenu.nodeId);
    if (!node) return null;

    const targetFolderId = dropMenu.targetFolderId;
    const targetPath = desktopMode ? '/home/Desktop' : buildPath(targetFolderId, fsNodes);
    const sourcePath = buildPath(node.parentId, fsNodes);

    return (
      <DropFileMenu
        opened={true}
        position={dropMenu.position}
        sourceNode={node}
        sourcePath={sourcePath}
        targetFolderId={targetFolderId}
        targetPath={targetPath}
        onClose={hideDropMenu}
      />
    );
  }, [dropMenu, fsNodes, desktopMode, hideDropMenu]);

  return {
    showDropMenu,
    hideDropMenu,
    DropMenuElement,
  };
}
