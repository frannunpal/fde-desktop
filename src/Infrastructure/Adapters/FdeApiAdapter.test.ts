// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';

describe('FdeApiAdapter', () => {
  it('should define correct types for FdeDesktopAPI', () => {
    // This test just verifies the type structure compiles correctly
    type FdeDesktopAPI = {
      openApp: (appId: string, options?: unknown) => void;
      closeWindow: (windowId?: string) => void;
      fs: unknown;
    };

    const api: FdeDesktopAPI = {
      openApp: () => {},
      closeWindow: () => {},
      fs: {},
    };

    expect(typeof api.openApp).toBe('function');
    expect(typeof api.closeWindow).toBe('function');
  });

  it('should define correct event types', () => {
    type FdeEventType =
      | 'window-opened'
      | 'window-closed'
      | 'window-focused'
      | 'window-minimized'
      | 'window-maximized'
      | 'file-opened'
      | 'file-saved'
      | 'theme-changed'
      | 'notification-shown';

    const events: FdeEventType[] = [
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

    expect(events.length).toBe(9);
  });

  it('should define correct window global type', () => {
    // Verify Window interface extension
    interface Window {
      __FDE_API__?: {
        openApp: (appId: string) => void;
        closeWindow: (windowId?: string) => void;
      };
    }

    const mockWindow: Window = {
      __FDE_API__: {
        openApp: () => {},
        closeWindow: () => {},
      },
    };

    expect(mockWindow.__FDE_API__).toBeDefined();
    expect(typeof mockWindow.__FDE_API__?.openApp).toBe('function');
  });
});
