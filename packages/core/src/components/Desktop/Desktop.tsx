import { type FC, useEffect, useRef, useMemo } from 'react';
import { useDesktopStore } from '../../stores/desktopStore';
import { useSettingsStore } from '../../stores/settingsStore';
import type { DesktopAreaProps } from '../../interfaces/IComponentProps';
import { TASKBAR_HEIGHT } from '../../constants/layout';
import { NOISE_WIDTH } from '../../constants/wallpaper';
import { useDroppableArea, ACCEPTED_TYPES } from '../../hooks/useDragDrop';
import WebGLWallpaperCanvas from './WebGLWallpaperCanvas';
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
  const selectIcon = useDesktopStore(state => state.selectIcon);
  const desktopFolderId = useDesktopStore(state => state.desktopFolderId);
  const rootRef = useRef<HTMLDivElement>(null);
  const wallpaperHasNoise = useSettingsStore(state => state.wallpaperHasNoise);
  const wallpaperNoiseOpacity = useSettingsStore(state => state.wallpaperNoiseOpacity);
  const wallpaperShader = useSettingsStore(state => state.wallpaperShader);
  const wallpaperShaderSpeed = useSettingsStore(state => state.wallpaperShaderSpeed);
  const wallpaperShaderIntensity = useSettingsStore(state => state.wallpaperShaderIntensity);

  const { setNodeRef: setDropRef, isOver: isDropOver } = useDroppableArea({
    target: {
      type: 'desktop',
      id: desktopFolderId ?? 'desktop',
      name: 'Desktop',
      accepts: ACCEPTED_TYPES['desktop'],
      metadata: { appId: 'files' },
    },
    disabled: !desktopFolderId,
  });

  const { backgroundImage, noiseImageUrl } = useMemo(() => {
    if (wallpaperModule === 'gradient' || wallpaperModule === 'webgl') {
      const wp = wallpaper ?? '';
      // Match url(data:image/png;base64,...)
      const noiseUrlMatch = wp.match(/url\(data:image\/png;base64,[^)]+\)/);
      const noiseUrl = noiseUrlMatch ? noiseUrlMatch[0].replace(/url\((.*)\)/, '$1') : '';
      return {
        // The live shader paints the background itself; the gradient keeps its CSS.
        backgroundImage: wallpaperModule === 'gradient' ? wp : '',
        noiseImageUrl: noiseUrl,
      };
    }
    return {
      backgroundImage: wallpaper ? `url(${wallpaper})` : '',
      noiseImageUrl: '',
    };
  }, [wallpaper, wallpaperModule]);

  const noiseOpacity = wallpaperNoiseOpacity / 100;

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

  const style = {
    '--taskbar-height': `${TASKBAR_HEIGHT}px`,
    '--noise-tile-size': `${NOISE_WIDTH}px`,
  } as React.CSSProperties;

  return (
    <div
      ref={(node: HTMLDivElement | null) => {
        rootRef.current = node;
        setDropRef(node);
      }}
      className={classes.root}
      data-testid="desktop-area"
      style={style}
      onContextMenu={onContextMenu}
      data-drop-active={isDropOver || undefined}
      onClick={() => selectIcon(null)}
    >
      <div
        className={classes.background}
        style={{
          backgroundImage,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundColor: backgroundColor ?? 'transparent',
        }}
      >
        {wallpaperModule === 'webgl' && (
          <WebGLWallpaperCanvas
            preset={wallpaperShader}
            speed={wallpaperShaderSpeed}
            intensity={wallpaperShaderIntensity}
          />
        )}
      </div>
      {wallpaperHasNoise && noiseImageUrl && (
        <div
          className={classes.noiseOverlay}
          style={{ backgroundImage: `url(${noiseImageUrl})`, opacity: noiseOpacity }}
        />
      )}
      {children}
    </div>
  );
};

export default Desktop;
