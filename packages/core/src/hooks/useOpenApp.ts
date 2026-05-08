import { useCallback } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import { APPS } from '../constants/apps';
import { randomWindowPosition } from '../constants/Animations';
import { useAdaptiveDimensions } from './useAdaptiveDimensions';
import { getRegistryEntry } from '../components/Window/helperRegistry';

export type OpenHookOptions = {
  contentData?: Record<string, unknown>;
  position?: { x: number; y: number };
  size?: { width: number; height: number };
  parentId?: string;
};

export const useOpenApp = () => {
  const openWindow = useDesktopStore(state => state.openWindow);
  const focusWindow = useDesktopStore(state => state.focusWindow);
  const windows = useDesktopStore(state => state.windows);
  const customApps = useDesktopStore(state => state.customApps);
  const adaptiveDimensions = useAdaptiveDimensions();

  return useCallback(
    (appId: string, { contentData, position, size, parentId }: OpenHookOptions = {}) => {
      const app = APPS.find(a => a.id === appId);
      const customApp = customApps.find(a => a.id === appId);
      // Registry entry carries window props for user-registered apps not in APPS
      const registryEntry = getRegistryEntry(appId);

      const isSingleWindow =
        app?.singleWindow === true ||
        customApp?.window?.singleWindow === true ||
        registryEntry?.singleWindow === true;

      if (isSingleWindow) {
        const existingWindow = windows.find(w => w.content === appId);
        if (existingWindow) {
          focusWindow(existingWindow.id);
          return;
        }
      }

      const { x, y } = position ?? randomWindowPosition();
      openWindow({
        title:
          app?.name ??
          registryEntry?.appName ??
          customApp?.name ??
          appId.charAt(0).toUpperCase() + appId.slice(1),
        content: appId,
        icon: app?.icon ?? registryEntry?.icon ?? customApp?.icon,
        fcIcon: app?.fcIcon ?? registryEntry?.fcIcon,
        iconUrl: app?.iconUrl ?? registryEntry?.iconUrl,
        iconColor: app?.iconColor ?? registryEntry?.iconColor,
        canMaximize:
          app?.canMaximize ?? registryEntry?.canMaximize ?? customApp?.window?.canMaximize,
        x,
        y,
        width:
          size?.width ??
          app?.defaultWidth ??
          registryEntry?.defaultWidth ??
          customApp?.window?.defaultWidth ??
          adaptiveDimensions.defaultWidth,
        height:
          size?.height ??
          app?.defaultHeight ??
          registryEntry?.defaultHeight ??
          customApp?.window?.defaultHeight ??
          adaptiveDimensions.defaultHeight,
        minWidth:
          app?.minWidth === false ||
          registryEntry?.minWidth === false ||
          customApp?.window?.minWidth === false
            ? undefined
            : (app?.minWidth ??
              registryEntry?.minWidth ??
              customApp?.window?.minWidth ??
              adaptiveDimensions.minWidth),
        minHeight:
          app?.minHeight === false ||
          registryEntry?.minHeight === false ||
          customApp?.window?.minHeight === false
            ? undefined
            : (app?.minHeight ??
              registryEntry?.minHeight ??
              customApp?.window?.minHeight ??
              adaptiveDimensions.minHeight),
        contentData: {
          ...contentData,
          ...(app?.autoLoad ? { autoLoad: app.autoLoad } : {}),
        },
        alwaysOnTop: app?.alwaysOnTop ?? registryEntry?.alwaysOnTop,
        parentId,
      });
    },
    [openWindow, focusWindow, windows, customApps, adaptiveDimensions],
  );
};
