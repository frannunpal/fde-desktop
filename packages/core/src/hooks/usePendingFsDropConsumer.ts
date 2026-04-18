import { useEffect } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import type { DropMenuState } from './useDropMenu';

export function usePendingFsDropConsumer(
  currentFolderId: string | null,
  onDropMenuOpen: (params: DropMenuState) => void,
): void {
  const pendingFsDrop = useDesktopStore(state => state.pendingFsDrop);
  const setPendingFsDrop = useDesktopStore(state => state.setPendingFsDrop);

  useEffect(() => {
    if (!pendingFsDrop) return;

    const targetFolderId = pendingFsDrop.targetFolderId;
    const expectedFolderId = currentFolderId ?? 'root';

    if (targetFolderId === expectedFolderId) {
      const resolvedFolderId = targetFolderId === 'root' ? null : targetFolderId;
      onDropMenuOpen({
        nodeId: pendingFsDrop.nodeId,
        targetFolderId: resolvedFolderId,
        position: pendingFsDrop.position,
      });
      setPendingFsDrop(null);
    }
  }, [pendingFsDrop, currentFolderId, onDropMenuOpen, setPendingFsDrop]);
}
