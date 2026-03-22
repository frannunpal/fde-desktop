// FranDesktop API - Available at runtime via window.__FRAN_API__
// This interface describes the API provided by the fran-desktop framework

declare global {
  interface Window {
    __FRAN_API__:
      | {
          // Window management
          openApp: (appId: string, options?: { contentData?: unknown }) => void;
          closeWindow: (windowId?: string) => void;
          minimizeWindow: (windowId?: string) => void;
          maximizeWindow: (windowId?: string) => void;
          restoreWindow: (windowId?: string) => void;
          focusWindow: (windowId?: string) => void;

          // Notifications
          showNotification: (options: {
            title: string;
            message: string;
            type?: 'info' | 'success' | 'error' | 'warning';
            fcIcon?: string;
          }) => string;
          hideNotification: (notificationId: string) => void;

          // Window state
          getWindows: () => unknown[];
          getActiveWindow: () => unknown | null;

          // Events
          on: (event: string, callback: (data: unknown) => void) => () => void;
          off: (event: string, callback: (data: unknown) => void) => void;

          // Dynamic app lifecycle
          appReady: (appId: string) => void;
          registerAppInstance: (appId: string, instance: unknown) => void;
        }
      | undefined;
  }
}

export {};
