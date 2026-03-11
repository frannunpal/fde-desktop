import { type FC, useEffect, useRef } from 'react';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useResolvedUrl } from '@presentation/Hooks/useResolvedUrl';
import type { DesktopAreaProps } from '@/Shared/Interfaces/IComponentProps';
import { TASKBAR_HEIGHT } from '@/Shared/Constants/layout';
import defaultWallpaper from '/Images/wallpaper.jpg';
import classes from './DesktopArea.module.css';

const DesktopArea: FC<DesktopAreaProps> = ({ children, onContextMenu }) => {
  const desktop = useSettingsStore(state => state.theme.desktop);
  const wallpaper = useSettingsStore(state => state.wallpaper);
  const resolvedWallpaper = useResolvedUrl(wallpaper ?? undefined);
  const setViewportSize = useDesktopStore(state => state.setViewportSize);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0]?.contentRect ?? {};
      if (width && width > 0 && height && height > 0) {
        setViewportSize(width, height);
      }
    });

    observer.observe(root);

    return () => observer.disconnect();
  }, [setViewportSize]);

  return (
    <div
      ref={rootRef}
      className={classes.root}
      data-testid="desktop-area"
      style={
        {
          '--taskbar-height': `${TASKBAR_HEIGHT}px`,
          backgroundColor: desktop,
          backgroundImage: `url(${resolvedWallpaper ?? defaultWallpaper})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        } as React.CSSProperties
      }
      onContextMenu={onContextMenu}
    >
      {children}
    </div>
  );
};

export default DesktopArea;
