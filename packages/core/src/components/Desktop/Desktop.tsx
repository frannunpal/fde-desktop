import { type FC, useEffect, useRef } from 'react';
import { useDesktopStore } from '../../stores/desktopStore';
import type { DesktopAreaProps } from '../../interfaces/IComponentProps';
import { TASKBAR_HEIGHT } from '../../constants/layout';
import { getWallpaperBackgroundStyle } from '../../utils/gradient';
import classes from './Desktop.module.css';

export interface DesktopProps extends DesktopAreaProps {
  wallpaper?: string;
  wallpaperModule?: string;
  backgroundColor?: string;
}

const Desktop: FC<DesktopProps> = ({
  children,
  onContextMenu,
  wallpaper,
  wallpaperModule,
  backgroundColor,
}) => {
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

  const backgroundStyle = getWallpaperBackgroundStyle(wallpaper, wallpaperModule ?? 'default');

  return (
    <div
      ref={rootRef}
      className={classes.root}
      data-testid="desktop-area"
      style={
        {
          '--taskbar-height': `${TASKBAR_HEIGHT}px`,
          backgroundColor: backgroundColor ?? 'transparent',
          backgroundImage: backgroundStyle,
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

export default Desktop;
