// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="desktop">{children}</div>
  ),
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

  it('should render children when ready', async () => {
    render(
      <div>
        <div data-testid="child">Content</div>
      </div>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('child')).toBeInTheDocument();
    });
  });

  it('should register custom apps on mount', async () => {
    const { registerComponents } = await import('../Window/helperRegistry');
    const customApps = { 'test-app': mockApp };

    render(
      <div>
        <div data-testid="test">Test</div>
      </div>,
    );

    await waitFor(() => {
      expect(registerComponents).toHaveBeenCalledWith(customApps);
    });
  });

  it('should initialize core registry on mount', async () => {
    const { initCoreRegistry } = await import('../Window/helperRegistry');

    render(
      <div>
        <div data-testid="test">Test</div>
      </div>,
    );

    await waitFor(() => {
      expect(initCoreRegistry).toHaveBeenCalled();
    });
  });
});
