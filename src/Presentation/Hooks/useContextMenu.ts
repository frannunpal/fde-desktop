import { useState, useCallback } from 'react';
import type { MouseEvent } from 'react';
import type { MenuPosition } from '@/Shared/Interfaces/IMenuPosition';
import { APPS } from '@shared/Constants/apps';

interface UseContextMenuReturn {
  opened: boolean;
  position: MenuPosition;
  open: (e: MouseEvent, offsetY?: number) => void;
  close: () => void;
}

export const useContextMenu = (offsetY = 0, appId?: string): UseContextMenuReturn => {
  const [opened, setOpened] = useState(false);
  const [position, setPosition] = useState<MenuPosition>({ x: 0, y: 0 });

  const open = useCallback(
    (e: MouseEvent, customOffsetY?: number) => {
      e.preventDefault();

      if (appId) {
        const app = APPS.find(a => a.id === appId);
        if (!app?.hasContextMenu) {
          e.stopPropagation();
          return;
        }
      }

      setPosition({ x: e.clientX, y: e.clientY + (customOffsetY ?? offsetY) });
      setOpened(true);
    },
    [offsetY, appId],
  );

  const close = useCallback(() => setOpened(false), []);

  return { opened, position, open, close };
};
