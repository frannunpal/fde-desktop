import type { WindowEntity } from '@/Shared/Interfaces/WindowEntity';
import type { IFileSystem } from '@/Shared/Interfaces/IFileSystem';

export interface OpenAppOptions {
  title?: string;
  icon?: string;
  contentData?: Record<string, unknown>;
  position?: { x?: number; y?: number };
  size?: { width?: number; height?: number };
}

export interface FileDialogOptions {
  acceptedMimeTypes?: string[];
  multiple?: boolean;
  defaultPath?: string;
}

export interface SaveDialogOptions {
  defaultName?: string;
  defaultPath?: string;
  acceptedMimeTypes?: string[];
}

export interface NotificationOptions {
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
}

export type FranEventType =
  | 'window-opened'
  | 'window-closed'
  | 'window-focused'
  | 'window-minimized'
  | 'window-maximized'
  | 'file-opened'
  | 'file-saved'
  | 'theme-changed'
  | 'notification-shown';

export interface FranEventPayloads {
  'window-opened': { windowId: string; content: string };
  'window-closed': { windowId: string };
  'window-focused': { windowId: string };
  'window-minimized': { windowId: string };
  'window-maximized': { windowId: string };
  'file-opened': { path: string; appId?: string };
  'file-saved': { path: string; success: boolean };
  'theme-changed': { theme: string };
  'notification-shown': { notificationId: string };
}

export interface FranDesktopAPI {
  openApp: (appId: string, options?: OpenAppOptions) => void;
  closeWindow: (windowId?: string) => void;
  minimizeWindow: (windowId?: string) => void;
  maximizeWindow: (windowId?: string) => void;
  restoreWindow: (windowId?: string) => void;
  focusWindow: (windowId?: string) => void;

  openFile: (path: string, appId?: string) => void;
  openFileDialog: (options?: FileDialogOptions) => Promise<string | null>;
  saveFile: (content: string, options?: SaveDialogOptions) => Promise<boolean>;
  saveFileDialog: (options?: SaveDialogOptions) => Promise<string | null>;

  getTheme: () => Record<string, unknown>;
  setTheme: (theme: Record<string, unknown>) => void;

  showNotification: (options: NotificationOptions) => string;
  hideNotification: (notificationId: string) => void;

  getWindows: () => WindowEntity[];
  getActiveWindow: () => WindowEntity | null;
  getWindowById: (windowId: string) => WindowEntity | null;

  fs: IFileSystem;

  on: <T extends FranEventType>(
    event: T,
    callback: (data: FranEventPayloads[T]) => void,
  ) => () => void;
  off: <T extends FranEventType>(event: T, callback: (data: FranEventPayloads[T]) => void) => void;

  appReady: (appId: string) => void;
  registerAppInstance: (appId: string, instance: unknown) => void;
}

declare global {
  interface Window {
    __FRAN_API__?: FranDesktopAPI;
  }
}
