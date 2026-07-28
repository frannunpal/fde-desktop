import { useState, useCallback, useRef, useEffect } from 'react';
import type { MouseEvent } from 'react';
import type { MenuPosition } from '../interfaces/IMenuPosition';
import { APPS } from '../constants/apps';

interface UseContextMenuReturn {
  opened: boolean;
  position: MenuPosition;
  open: (e: MouseEvent, offsetY?: number) => void;
  close: () => void;
  ref: React.RefObject<HTMLDivElement | null>;
}

export const useContextMenu = (offsetY = 0, appId?: string): UseContextMenuReturn => {
  const [opened, setOpened] = useState(false);
  const [position, setPosition] = useState<MenuPosition>({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement | null>(null);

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

  // Outside-click detection — no setTimeout(0) needed
  useEffect(() => {
    if (!opened) return;
    const handleClick = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpened(false);
      }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [opened]);

  return { opened, position, open, close, ref };
};
