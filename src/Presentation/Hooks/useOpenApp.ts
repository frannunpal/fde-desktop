import { useCallback } from 'react';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { APPS } from '@shared/Constants/apps';
import { randomWindowPosition } from '@shared/Constants/Animations';
import { useAdaptiveDimensions } from './useAdaptiveDimensions';

export type OpenAppOptions = {
  /** Extra data passed to the window's content component. */
  contentData?: Record<string, unknown>;
  /** Override position (e.g. for the initial seed window). */
  position?: { x: number; y: number };
};

/**
 * Returns a stable `openApp(appId, options?)` callback that looks up app
 * metadata from static or dynamic apps, picks a random desktop position
 * (unless overridden) and calls `openWindow` on the desktop store.
 */
export const useOpenApp = () => {
  const openWindow = useDesktopStore(state => state.openWindow);
  const dynamicApps = useDesktopStore(state => state.dynamicApps);
  const adaptiveDimensions = useAdaptiveDimensions();

  return useCallback(
    (appId: string, { contentData, position }: OpenAppOptions = {}) => {
      const app = APPS.find(a => a.id === appId);
      const dynamicApp = dynamicApps.find(a => a.id === appId);
      const { x, y } = position ?? randomWindowPosition();
      openWindow({
        title: app?.name ?? dynamicApp?.name ?? appId.charAt(0).toUpperCase() + appId.slice(1),
        content: appId,
        icon: app?.icon ?? dynamicApp?.icon,
        fcIcon: app?.fcIcon,
        iconUrl: app?.iconUrl,
        iconColor: app?.iconColor,
        canMaximize: app?.canMaximize ?? dynamicApp?.window?.canMaximize,
        x,
        y,
        width:
          app?.defaultWidth ?? dynamicApp?.window?.defaultWidth ?? adaptiveDimensions.defaultWidth,
        height:
          app?.defaultHeight ??
          dynamicApp?.window?.defaultHeight ??
          adaptiveDimensions.defaultHeight,
        minWidth:
          app?.minWidth === false || dynamicApp?.window?.minWidth === false
            ? undefined
            : (app?.minWidth ?? dynamicApp?.window?.minWidth ?? adaptiveDimensions.minWidth),
        minHeight:
          app?.minHeight === false || dynamicApp?.window?.minHeight === false
            ? undefined
            : (app?.minHeight ?? dynamicApp?.window?.minHeight ?? adaptiveDimensions.minHeight),
        contentData: {
          ...contentData,
          ...(app?.autoLoad ? { autoLoad: app.autoLoad } : {}),
        },
        alwaysOnTop: app?.alwaysOnTop,
      });
    },
    [openWindow, dynamicApps, adaptiveDimensions],
  );
};
