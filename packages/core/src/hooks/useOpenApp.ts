import { useCallback } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import { APPS } from '../constants/apps';
import { randomWindowPosition } from '../constants/Animations';
import { useAdaptiveDimensions } from './useAdaptiveDimensions';

export type OpenHookOptions = {
  contentData?: Record<string, unknown>;
  position?: { x: number; y: number };
};

export const useOpenApp = () => {
  const openWindow = useDesktopStore(state => state.openWindow);
  const focusWindow = useDesktopStore(state => state.focusWindow);
  const windows = useDesktopStore(state => state.windows);
  const customApps = useDesktopStore(state => state.customApps);
  const adaptiveDimensions = useAdaptiveDimensions();

  return useCallback(
    (appId: string, { contentData, position }: OpenHookOptions = {}) => {
      const app = APPS.find(a => a.id === appId);
      const customApp = customApps.find(a => a.id === appId);

      const allowMultiple = app?.multipleWindow === true;

      if (!allowMultiple) {
        const existingWindow = windows.find(w => w.content === appId);
        if (existingWindow) {
          focusWindow(existingWindow.id);
          return;
        }
      }

      const { x, y } = position ?? randomWindowPosition();
      openWindow({
        title: app?.name ?? customApp?.name ?? appId.charAt(0).toUpperCase() + appId.slice(1),
        content: appId,
        icon: app?.icon ?? customApp?.icon,
        fcIcon: app?.fcIcon,
        iconUrl: app?.iconUrl,
        iconColor: app?.iconColor,
        canMaximize: app?.canMaximize ?? customApp?.window?.canMaximize,
        x,
        y,
        width:
          app?.defaultWidth ?? customApp?.window?.defaultWidth ?? adaptiveDimensions.defaultWidth,
        height:
          app?.defaultHeight ??
          customApp?.window?.defaultHeight ??
          adaptiveDimensions.defaultHeight,
        minWidth:
          app?.minWidth === false || customApp?.window?.minWidth === false
            ? undefined
            : (app?.minWidth ?? customApp?.window?.minWidth ?? adaptiveDimensions.minWidth),
        minHeight:
          app?.minHeight === false || customApp?.window?.minHeight === false
            ? undefined
            : (app?.minHeight ?? customApp?.window?.minHeight ?? adaptiveDimensions.minHeight),
        contentData: {
          ...contentData,
          ...(app?.autoLoad ? { autoLoad: app.autoLoad } : {}),
        },
        alwaysOnTop: app?.alwaysOnTop,
      });
    },
    [openWindow, focusWindow, windows, customApps, adaptiveDimensions],
  );
};
