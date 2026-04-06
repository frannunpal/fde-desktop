import { describe, it, expect } from 'vitest';
import type { FdeDesktopAPI, FdeEventType, FdeEventPayloads } from './FdeApi';

describe('FdeAPI types', () => {
  it('should have correct structure for FdeDesktopAPI', () => {
    const apiMethods: Array<keyof FdeDesktopAPI> = [
      'openApp',
      'closeWindow',
      'minimizeWindow',
      'maximizeWindow',
      'restoreWindow',
      'focusWindow',
      'openFile',
      'openFileDialog',
      'saveFile',
      'saveFileDialog',
      'getTheme',
      'setTheme',
      'showNotification',
      'hideNotification',
      'getWindows',
      'getActiveWindow',
      'getWindowById',
      'fs',
      'on',
      'off',
      'appReady',
      'registerAppInstance',
    ];

    expect(apiMethods.length).toBe(22);
  });

  it('should have correct event types', () => {
    const eventTypes: FdeEventType[] = [
      'window-opened',
      'window-closed',
      'window-focused',
      'window-minimized',
      'window-maximized',
      'file-opened',
      'file-saved',
      'theme-changed',
      'notification-shown',
    ];

    expect(eventTypes.length).toBe(9);
  });

  it('should have correct event payload structure', () => {
    const windowOpenedPayload: FdeEventPayloads['window-opened'] = {
      windowId: 'test-window',
      content: 'files',
    };

    const windowClosedPayload: FdeEventPayloads['window-closed'] = {
      windowId: 'test-window',
    };

    const fileOpenedPayload: FdeEventPayloads['file-opened'] = {
      path: '/home/user/test.txt',
      appId: 'files',
    };

    expect(windowOpenedPayload.windowId).toBe('test-window');
    expect(windowClosedPayload.windowId).toBe('test-window');
    expect(fileOpenedPayload.path).toBe('/home/user/test.txt');
  });
});
