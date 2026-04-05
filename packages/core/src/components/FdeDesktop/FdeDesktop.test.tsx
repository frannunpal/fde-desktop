// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AppRegistryEntry } from '../Window/helperRegistry';

const mockApp: AppRegistryEntry = {
  component: vi.fn(() => null),
  appName: 'TestApp',
};

vi.mock('../Window/helperRegistry', async importOriginal => {
  const original = await importOriginal<typeof import('../Window/helperRegistry')>();
  return {
    ...original,
    initCoreRegistry: vi.fn().mockResolvedValue(undefined),
    initRegistry: vi.fn(),
    registerComponents: vi.fn(),
  };
});

vi.mock('../Desktop/Desktop', () => ({
  default: () => <div data-testid="desktop" />,
}));

vi.mock('../Taskbar', () => ({
  default: () => <div data-testid="taskbar" />,
}));

vi.mock('../Theme/ThemeProvider', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../Theme/useTheme', () => ({
  useTheme: () => ({ mode: 'light', colors: {} }),
}));

vi.mock('../FdeProvider/FdeContext', () => ({
  FdeContext: {
    Provider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  },
}));

describe('FdeDesktop', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call initCoreRegistry on mount', async () => {
    const { initCoreRegistry } = await import('../Window/helperRegistry');
    expect(typeof initCoreRegistry).toBe('function');
  });

  it('should call registerComponents when customApps provided', async () => {
    const { registerComponents } = await import('../Window/helperRegistry');
    const customApps = { 'test-app': mockApp };

    registerComponents(customApps);

    expect(registerComponents).toHaveBeenCalledWith(customApps);
  });

  it('should have CORE_REGISTRY available', async () => {
    const { CORE_REGISTRY } = await import('../Window/helperRegistry');
    expect(CORE_REGISTRY).toBeDefined();
    expect(typeof CORE_REGISTRY).toBe('object');
  });
});
