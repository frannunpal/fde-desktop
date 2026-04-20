import { useCallback } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import { getAppIdForMime } from '../utils/getAppIdForMime';
import { useOpenApp } from './useOpenApp';
import type { DragItemData, DropTarget } from './useDragDrop';
import type { DropMenuState } from './useDropMenu';

interface UseGlobalDropHandlerOptions {
  showDesktopDropMenu: (params: DropMenuState) => void;
}

export function useGlobalDropHandler({
  showDesktopDropMenu,
}: UseGlobalDropHandlerOptions): (
  item: DragItemData,
  target: DropTarget,
  position: { x: number; y: number },
) => void {
  const fsNodes = useDesktopStore(state => state.fsNodes);
  const windows = useDesktopStore(state => state.windows);
  const desktopFolderId = useDesktopStore(state => state.desktopFolderId);
  const setPendingFsDrop = useDesktopStore(state => state.setPendingFsDrop);
  const closeWindow = useDesktopStore(state => state.closeWindow);
  const openApp = useOpenApp();

  return useCallback(
    (item: DragItemData, target: DropTarget, position: { x: number; y: number }) => {
      // --- Drop sobre ventana ---
      if (target.type === 'window' && target.metadata?.appId) {
        if (!target.metadata.isCompatible) return;

        const node = fsNodes.find(n => n.id === item.id);
        if (!node) return;

        const targetAppId = target.metadata.appId;

        if (targetAppId === 'files') {
          const meta = target.metadata.currentFolderId as string | null | undefined;
          const targetFolderId = meta != null ? meta : 'root';
          setPendingFsDrop({ nodeId: item.id, targetFolderId, position });
          return;
        }

        if (node.type !== 'file') return;

        const result = getAppIdForMime(node);
        if (!result) return;

        // Close and reopen at the same position/size — apps init from contentData on mount.
        const windowId = target.id.replace('window-drop-', '');
        const existingWindow = windows.find(w => w.id === windowId && w.isOpen);
        if (existingWindow && result.appId === targetAppId) {
          closeWindow(existingWindow.id);
          openApp(result.appId, {
            contentData: result.contentData,
            position: { x: existingWindow.x, y: existingWindow.y },
            size: { width: existingWindow.width, height: existingWindow.height },
          });
        } else {
          openApp(result.appId, { contentData: result.contentData });
        }
        return;
      }

      // --- Drop sobre carpeta del filesystem (p.ej. main de FilesApp) ---
      if (target.type === 'filesystem-folder') {
        setPendingFsDrop({ nodeId: item.id, targetFolderId: target.id, position });
        return;
      }

      // --- Drop sobre el escritorio ---
      if (target.type === 'desktop' && desktopFolderId) {
        if (item.sourceType === 'desktop') return;
        showDesktopDropMenu({ nodeId: item.id, targetFolderId: desktopFolderId, position });
      }
    },
    [
      fsNodes,
      windows,
      desktopFolderId,
      setPendingFsDrop,
      closeWindow,
      openApp,
      showDesktopDropMenu,
    ],
  );
}
