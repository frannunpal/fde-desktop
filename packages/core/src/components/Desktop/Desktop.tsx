import { type FC, useEffect, useRef } from 'react';
import { useDesktopStore } from '../../stores/desktopStore';
import type { DesktopAreaProps } from '../../interfaces/IComponentProps';
import { TASKBAR_HEIGHT } from '../../constants/layout';
import classes from './Desktop.module.css';

const DEFAULT_BACKGROUND =
  'linear-gradient(90deg, rgba(42, 123, 155, 1) 0%, rgba(87, 199, 133, 1) 50%, rgba(237, 221, 83, 1) 100%)';

export interface DesktopProps extends DesktopAreaProps {
  wallpaper?: string;
  backgroundColor?: string;
}

const Desktop: FC<DesktopProps> = ({ children, onContextMenu, wallpaper, backgroundColor }) => {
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

  const backgroundStyle = wallpaper ? `url(${wallpaper})` : DEFAULT_BACKGROUND;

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
