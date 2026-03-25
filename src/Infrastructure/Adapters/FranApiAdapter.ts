import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useDynamicAppStore } from '@presentation/Store/dynamicAppStore';
import type {
  FranDesktopAPI,
  OpenAppOptions,
  FileDialogOptions,
  SaveDialogOptions,
  NotificationOptions,
  FranEventType,
  FranEventPayloads,
} from '@/Shared/Types/FranApi';
import type { CustomThemeColors } from '@/Shared/Interfaces/ISettingsState';
import type { IFileSystem } from '@/Shared/Interfaces/IFileSystem';
import { APPS } from '@shared/Constants/apps';
import { isDocker } from '@shared/Utils/getRuntime';
import { IndexedDBFileSystem } from './IndexedDBFileSystem';
import { DockerFileSystemAdapter } from './DockerFileSystemAdapter';
import { generateUUID } from '@/Shared/Utils/uuid';

type EventCallback<T = unknown> = (data: T) => void;

let apiInstance: FranDesktopAPI | null = null;
let fsAdapter: IFileSystem | null = null;
const subscribers: Map<string, Set<EventCallback>> = new Map();

function getFileSystemAdapter(): IFileSystem {
  if (!fsAdapter) {
    fsAdapter = isDocker() ? new DockerFileSystemAdapter() : new IndexedDBFileSystem();
    fsAdapter.initialize?.();
  }
  return fsAdapter;
}

function getActiveWindowId(): string | null {
  const { windows } = useDesktopStore.getState();
  const visibleWindows = windows.filter(w => w.isOpen && w.state !== 'minimized');
  if (visibleWindows.length === 0) return null;
  return (
    visibleWindows.reduce((max, w) => (w.zIndex > (max?.zIndex ?? -1) ? w : max), visibleWindows[0])
      ?.id ?? null
  );
}

function emitEvent<T extends FranEventType>(event: T, data: FranEventPayloads[T]): void {
  const callbacks = subscribers.get(event);
  if (callbacks) {
    callbacks.forEach(cb => {
      try {
        cb(data);
      } catch (err) {
        console.error(`[FranAPI] Error in subscriber for ${event}:`, err);
      }
    });
  }
}

const DEFAULT_WINDOW_SIZE = { width: 800, height: 600 };
const DEFAULT_WINDOW_POSITION = { x: 100, y: 100 };

export function initializeFranApi(): void {
  if (apiInstance) {
    console.warn('[FranAPI] Already initialized');
    return;
  }

  apiInstance = {
    openApp: (appId: string, options?: OpenAppOptions) => {
      const openWindow = useDesktopStore.getState().openWindow;
      const app = APPS.find(a => a.id === appId);

      const windowOptions = {
        content: appId,
        title: options?.title ?? app?.name ?? appId,
        icon: options?.icon ?? app?.icon ?? '📦',
        fcIcon: app?.fcIcon,
        iconUrl: app?.iconUrl,
        iconColor: app?.iconColor,
        width: options?.size?.width ?? app?.defaultWidth ?? DEFAULT_WINDOW_SIZE.width,
        height: options?.size?.height ?? app?.defaultHeight ?? DEFAULT_WINDOW_SIZE.height,
        x: options?.position?.x ?? DEFAULT_WINDOW_POSITION.x,
        y: options?.position?.y ?? DEFAULT_WINDOW_POSITION.y,
        minWidth: app?.minWidth !== false ? app?.minWidth : undefined,
        minHeight: app?.minHeight !== false ? app?.minHeight : undefined,
        canMaximize: app?.canMaximize ?? true,
        alwaysOnTop: app?.alwaysOnTop ?? false,
        contentData: options?.contentData,
      };

      openWindow(windowOptions);

      const windowId =
        useDesktopStore.getState().windows[useDesktopStore.getState().windows.length - 1]?.id ?? '';
      emitEvent('window-opened', { windowId, content: appId });
    },

    closeWindow: (windowId?: string) => {
      const id = windowId ?? getActiveWindowId();
      if (id) {
        useDesktopStore.getState().closeWindow(id);
        emitEvent('window-closed', { windowId: id });
      }
    },

    minimizeWindow: (windowId?: string) => {
      const id = windowId ?? getActiveWindowId();
      if (id) {
        useDesktopStore.getState().minimizeWindow(id);
        emitEvent('window-minimized', { windowId: id });
      }
    },

    maximizeWindow: (windowId?: string) => {
      const id = windowId ?? getActiveWindowId();
      if (id) {
        useDesktopStore.getState().maximizeWindow(id);
        emitEvent('window-maximized', { windowId: id });
      }
    },

    restoreWindow: (windowId?: string) => {
      const id = windowId ?? getActiveWindowId();
      if (id) {
        useDesktopStore.getState().restoreWindow(id);
      }
    },

    focusWindow: (windowId?: string) => {
      const id = windowId ?? getActiveWindowId();
      if (id) {
        useDesktopStore.getState().focusWindow(id);
        emitEvent('window-focused', { windowId: id });
      }
    },

    openFile: (path: string, _appId?: string) => {
      useDesktopStore.getState().openWindow({
        content: 'files',
        contentData: { initialPath: path },
        title: 'Files',
        icon: '📁',
        fcIcon: 'FcOpenedFolder',
        width: DEFAULT_WINDOW_SIZE.width,
        height: DEFAULT_WINDOW_SIZE.height,
        x: DEFAULT_WINDOW_POSITION.x,
        y: DEFAULT_WINDOW_POSITION.y,
      });
      emitEvent('file-opened', { path, appId: _appId });
    },

    openFileDialog: async (options?: FileDialogOptions): Promise<string | null> => {
      void options;
      console.warn('[FranAPI] openFileDialog not yet implemented');
      return null;
    },

    saveFile: async (content: string, options?: SaveDialogOptions): Promise<boolean> => {
      void content;
      void options;
      console.warn('[FranAPI] saveFile not yet implemented');
      return false;
    },

    saveFileDialog: async (options?: SaveDialogOptions): Promise<string | null> => {
      void options;
      console.warn('[FranAPI] saveFileDialog not yet implemented');
      return null;
    },

    getTheme: () => {
      return useSettingsStore.getState().theme as unknown as Record<string, unknown>;
    },

    setTheme: (theme: Record<string, unknown>) => {
      const customColors = theme as unknown as CustomThemeColors;
      if (customColors.taskbar && customColors.window && customColors.accent) {
        useSettingsStore.getState().setCustomThemeColors(customColors);
        emitEvent('theme-changed', { theme: JSON.stringify(theme) });
      }
    },

    showNotification: (options: NotificationOptions): string => {
      const id = generateUUID();
      useDesktopStore.getState().addNotification({
        id,
        title: options.title,
        message: options.message,
        fcIcon:
          options.type === 'error'
            ? 'FcCancel'
            : options.type === 'success'
              ? 'FcCheckmark'
              : 'FcInfo',
      });
      emitEvent('notification-shown', { notificationId: id });
      return id;
    },

    hideNotification: (notificationId: string) => {
      useDesktopStore.getState().removeNotification(notificationId);
    },

    getWindows: () => {
      return useDesktopStore.getState().windows;
    },

    getActiveWindow: () => {
      const windows = useDesktopStore.getState().windows;
      const activeId = getActiveWindowId();
      return activeId ? (windows.find(w => w.id === activeId) ?? null) : null;
    },

    getWindowById: (windowId: string) => {
      return useDesktopStore.getState().windows.find(w => w.id === windowId) ?? null;
    },

    on: <T extends FranEventType>(
      event: T,
      callback: (data: FranEventPayloads[T]) => void,
    ): (() => void) => {
      if (!subscribers.has(event)) {
        subscribers.set(event, new Set());
      }
      subscribers.get(event)!.add(callback as EventCallback);

      return () => {
        subscribers.get(event)?.delete(callback as EventCallback);
      };
    },

    off: <T extends FranEventType>(
      event: T,
      callback: (data: FranEventPayloads[T]) => void,
    ): void => {
      subscribers.get(event)?.delete(callback as EventCallback);
    },

    fs: getFileSystemAdapter(),

    appReady: (appId: string) => {
      useDynamicAppStore.getState().setAppReady(appId);
    },

    registerAppInstance: (appId: string, instance: unknown) => {
      useDynamicAppStore.getState().setAppReady(appId, instance);
    },
  };

  (window as unknown as { __FRAN_API__: FranDesktopAPI }).__FRAN_API__ = apiInstance;

  console.log('[FranAPI] Initialized');
}

export function getFranApi(): FranDesktopAPI {
  if (!apiInstance) {
    throw new Error('[FranAPI] API not initialized. Call initializeFranApi() first.');
  }
  return apiInstance;
}

export function isFranApiInitialized(): boolean {
  return apiInstance !== null;
}
