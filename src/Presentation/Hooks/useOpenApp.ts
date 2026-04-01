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
 * metadata from static or custom apps, picks a random desktop position
 * (unless overridden) and calls `openWindow` on the desktop store.
 *
 * If `multipleWindow: true` on the app, always opens a new window.
 * Otherwise, focuses existing window if one is already open.
 */
export const useOpenApp = () => {
  const openWindow = useDesktopStore(state => state.openWindow);
  const focusWindow = useDesktopStore(state => state.focusWindow);
  const windows = useDesktopStore(state => state.windows);
  const customApps = useDesktopStore(state => state.customApps);
  const adaptiveDimensions = useAdaptiveDimensions();

  return useCallback(
    (appId: string, { contentData, position }: OpenAppOptions = {}) => {
      const app = APPS.find(a => a.id === appId);
      const customApp = customApps.find(a => a.id === appId);

      // Check if multiple windows are allowed for this app
      const allowMultiple = app?.multipleWindow === true;

      // If not, check if a window for this app is already open
      if (!allowMultiple) {
        const existingWindow = windows.find(w => w.content === appId);
        if (existingWindow) {
          // Focus and restore the existing window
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
