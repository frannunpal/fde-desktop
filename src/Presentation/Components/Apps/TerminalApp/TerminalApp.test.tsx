// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

vi.mock('framer-motion', async () => await import('@/Shared/Testing/__mocks__/framer-motion.mock'));

const mockRuntime = vi.fn(() => 'browser');

vi.mock('@/Shared/Utils/getRuntime', () => ({
  getRuntime: () => mockRuntime(),
}));

// Mock Terminal from @xterm/xterm
vi.mock('@xterm/xterm', () => {
  class MockTerminal {
    write = vi.fn();
    clear = vi.fn();
    reset = vi.fn();
    onData = vi.fn(() => vi.fn());
    onResize = vi.fn(() => vi.fn());
    getSelection = vi.fn(() => '');
    paste = vi.fn();
    loadAddon = vi.fn();
    options = { scrollback: 5000 };
    cols = 80;
    rows = 24;
    dispose = vi.fn();
    open = vi.fn();
    constructor() {}
  }
  return {
    Terminal: MockTerminal,
  };
});

vi.mock('@xterm/addon-fit', () => ({
  FitAddon: vi.fn(function (this: { fit: () => void }) {
    this.fit = vi.fn();
  }),
}));

vi.mock('@xterm/addon-clipboard', () => ({
  ClipboardAddon: vi.fn(function (this: { activate: () => void; dispose: () => void }) {
    this.activate = vi.fn();
    this.dispose = vi.fn();
  }),
}));

const mockTerminalStore = {
  states: {} as Record<string, { scrollback: number; shell: string }>,
  getScrollback: vi.fn((id: string) => mockTerminalStore.states[id]?.scrollback ?? 5000),
  getShell: vi.fn((id: string) => mockTerminalStore.states[id]?.shell ?? '/bin/zsh'),
  setScrollback: vi.fn((id: string, scrollback: number) => {
    mockTerminalStore.states[id] = {
      ...(mockTerminalStore.states[id] ?? { scrollback: 5000, shell: '/bin/zsh' }),
      scrollback,
    };
  }),
  setShell: vi.fn((id: string, shell: string) => {
    mockTerminalStore.states[id] = {
      ...(mockTerminalStore.states[id] ?? { scrollback: 5000, shell: '/bin/zsh' }),
      shell,
    };
  }),
  reset: vi.fn((id: string) => {
    mockTerminalStore.states[id] = { scrollback: 5000, shell: '/bin/zsh' };
  }),
};

vi.mock('./terminalStore', () => ({
  useScrollback: (id: string) => mockTerminalStore.getScrollback(id),
  useShell: (id: string) => mockTerminalStore.getShell(id),
  useTerminalStore: vi.fn(() => ({
    setScrollback: mockTerminalStore.setScrollback,
    setShell: mockTerminalStore.setShell,
    reset: mockTerminalStore.reset,
  })),
}));

// Mock fetch for /api/shell
const mockFetch = vi.fn();
global.fetch = mockFetch;
mockFetch.mockResolvedValue({
  ok: true,
  json: () => Promise.resolve({ default: '/bin/zsh', available: ['/bin/sh', '/bin/zsh'] }),
});

const { default: TerminalApp } = await import('./TerminalApp');

const renderTerminal = (contentData: Record<string, unknown> = {}) => {
  const win = createMockWindowEntity({ contentData });
  const notifyReady = vi.fn((payload?: Record<string, unknown>) => {
    if (payload) win.contentData = { ...(win.contentData ?? {}), ...payload };
  });
  render(<TerminalApp window={win} notifyReady={notifyReady} />, { wrapper });
  return { win, notifyReady };
};

describe('TerminalApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockTerminalStore.states).forEach(key => delete mockTerminalStore.states[key]);
    mockRuntime.mockReturnValue('browser');
    mockFetch.mockClear();
  });

  describe('runtime detection', () => {
    it('should show TerminalNotSupported when runtime is browser', () => {
      mockRuntime.mockReturnValue('browser');
      renderTerminal();

      expect(screen.getByText('apps:terminal.notAvailable')).toBeInTheDocument();
    });

    it('should show TerminalNotSupported when runtime is electron', () => {
      mockRuntime.mockReturnValue('electron');
      renderTerminal();

      expect(screen.getByText('apps:terminal.notAvailable')).toBeInTheDocument();
    });

    it('should show XTermTerminal when runtime is docker', () => {
      mockRuntime.mockReturnValue('docker');
      renderTerminal();

      expect(screen.getByTestId('xterm-terminal')).toBeInTheDocument();
    });
  });

  describe('notifyReady', () => {
    it('should call notifyReady with terminal actions', async () => {
      mockRuntime.mockReturnValue('docker');
      const { notifyReady } = renderTerminal();

      // Wait for effects to run
      await vi.waitFor(() => {
        expect(notifyReady).toHaveBeenCalled();
      });

      const lastCall = notifyReady.mock.calls[notifyReady.mock.calls.length - 1];
      expect(lastCall[0]).toHaveProperty('clear');
      expect(lastCall[0]).toHaveProperty('reset');
      expect(lastCall[0]).toHaveProperty('copy');
      expect(lastCall[0]).toHaveProperty('paste');
      expect(lastCall[0]).toHaveProperty('reconnect');
      expect(lastCall[0]).toHaveProperty('setScrollback');
      expect(lastCall[0]).toHaveProperty('setShell');
    });
  });

  describe('store integration', () => {
    it('should call reset on mount', () => {
      mockRuntime.mockReturnValue('docker');
      renderTerminal({ windowId: 'win-1' });

      expect(mockTerminalStore.reset).toHaveBeenCalled();
    });
  });

  describe('TerminalNotSupported rendering', () => {
    it('should display the info icon and title', () => {
      mockRuntime.mockReturnValue('browser');
      renderTerminal();

      expect(screen.getByText('apps:terminal.notAvailable')).toBeInTheDocument();
      expect(screen.getByText('apps:terminal.notAvailableMessage')).toBeInTheDocument();
    });

    it('should show docker required message', () => {
      mockRuntime.mockReturnValue('browser');
      renderTerminal();

      expect(screen.getByText('apps:terminal.dockerRequired')).toBeInTheDocument();
    });
  });

  describe('shell API', () => {
    it('should fetch shell info when runtime is docker', async () => {
      mockRuntime.mockReturnValue('docker');
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ default: '/bin/bash', available: ['/bin/sh', '/bin/bash'] }),
      });

      renderTerminal();

      await vi.waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/shell');
      });
    });
  });
});
