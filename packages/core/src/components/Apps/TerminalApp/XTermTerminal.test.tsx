// @vitest-environment jsdom
import '../../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

// ── Hoisted mocks (set up before module imports) ────────────────────

const { mockTerminalInstance, mockFitAddonInstance, mockClipboardAddonInstance } =
  vi.hoisted(() => {
    const mockTerminalInstance = {
      open: vi.fn(),
      loadAddon: vi.fn(),
      onData: vi.fn(() => ({ dispose: vi.fn() })),
      onResize: vi.fn(() => ({ dispose: vi.fn() })),
      clear: vi.fn(),
      reset: vi.fn(),
      write: vi.fn(),
      getSelection: vi.fn(() => ''),
      paste: vi.fn(),
      dispose: vi.fn(),
      cols: 80,
      rows: 24,
      options: { scrollback: 1000 },
    };

    const mockFitAddonInstance = { fit: vi.fn(), dispose: vi.fn() };
    const mockClipboardAddonInstance = { dispose: vi.fn() };

    return { mockTerminalInstance, mockFitAddonInstance, mockClipboardAddonInstance };
  });

// Mock classes — constructor returns the mock instance
vi.mock('@xterm/xterm', () => ({
  Terminal: class MockTerminal {
    constructor() {
      return mockTerminalInstance;
    }
  },
}));

vi.mock('@xterm/addon-fit', () => ({
  FitAddon: class MockFitAddon {
    constructor() {
      return mockFitAddonInstance;
    }
  },
}));

vi.mock('@xterm/addon-clipboard', () => ({
  ClipboardAddon: class MockClipboardAddon {
    constructor() {
      return mockClipboardAddonInstance;
    }
  },
}));

vi.mock('./Terminal.module.css', () => ({
  default: {
    terminalContainer: 'terminalContainer',
    terminalWrapper: 'terminalWrapper',
    terminal: 'terminal',
    statusBar: 'statusBar',
    statusIndicator: 'statusIndicator',
    statusText: 'statusText',
    reconnectButton: 'reconnectButton',
  },
}));

vi.mock('@xterm/xterm/css/xterm.css', () => ({}));

// ── WebSocket mock ──────────────────────────────────────────────────
// Collected per-test instances so tests can inspect them
let mockWsInstances: Array<{
  url: string;
  readyState: number;
  onopen: (() => void) | null;
  onmessage: ((ev: { data: string }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  send: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
}> = [];

function createMockWebSocket(url: string) {
  const ws = {
    url,
    readyState: 0 as number, // CONNECTING
    onopen: null as (() => void) | null,
    onmessage: null as ((ev: { data: string }) => void) | null,
    onclose: null as (() => void) | null,
    onerror: null as (() => void) | null,
    send: vi.fn(),
    close: vi.fn(function (this: typeof ws) {
      this.readyState = 3; // CLOSED
      this.onclose?.();
    }),
  };
  mockWsInstances.push(ws);
  return ws;
}

// ── Import after mocks ──────────────────────────────────────────────

import XTermTerminal from './XTermTerminal';

// Helper to flush requestAnimationFrame callbacks
function flushRAF() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

describe('XTermTerminal', () => {
  beforeEach(() => {
    mockWsInstances = [];
    // Set up WebSocket mock — must happen after jsdom-setup's vi.clearAllMocks()
    // @ts-expect-error mock WebSocket for testing
    globalThis.WebSocket = vi.fn().mockImplementation(createMockWebSocket);
    // @ts-expect-error mock WebSocket statics
    globalThis.WebSocket.OPEN = 1;
    // @ts-expect-error mock WebSocket statics
    globalThis.WebSocket.CONNECTING = 0;
    // @ts-expect-error mock WebSocket statics
    globalThis.WebSocket.CLOSED = 3;
  });

  afterEach(() => {
    mockWsInstances = [];
  });

  describe('initialization', () => {
    it('renders status bar with "Idle" state on mount', () => {
      // Arrange & Act
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Assert
      expect(screen.getByText('Idle')).toBeInTheDocument();
    });

    it('opens terminal in the container element', () => {
      // Arrange & Act
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Assert
      expect(mockTerminalInstance.open).toHaveBeenCalledOnce();
    });

    it('loads FitAddon and ClipboardAddon', () => {
      // Arrange & Act
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Assert
      expect(mockTerminalInstance.loadAddon).toHaveBeenCalledTimes(2);
    });

    it('calls fitAddon.fit() after opening terminal', () => {
      // Arrange & Act
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Assert
      expect(mockFitAddonInstance.fit).toHaveBeenCalled();
    });

    it('creates WebSocket connection to /api/pty after mount', async () => {
      // Arrange & Act
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      // Assert
      expect(mockWsInstances.length).toBeGreaterThanOrEqual(1);
      expect(mockWsInstances[0].url).toContain('/api/pty');
    });

    it('transitions status to "connecting" when WebSocket is created', async () => {
      // Arrange & Act
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      // Assert
      expect(screen.getByText('Connecting...')).toBeInTheDocument();
    });

    it('sends start message when server sends ready event', async () => {
      // Arrange
      render(<XTermTerminal shell="/bin/bash" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      const ws = mockWsInstances[0];

      // Act - simulate WebSocket open and ready message
      await act(async () => {
        ws.readyState = 1; // OPEN
        ws.onopen?.();
      });

      await act(async () => {
        ws.onmessage?.({ data: JSON.stringify({ type: 'ready' }) });
      });

      // Assert
      expect(ws.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"start"'),
      );
      expect(ws.send).toHaveBeenCalledWith(
        expect.stringContaining('/bin/bash'),
      );
    });

    it('transitions to "connected" when PTY starts', async () => {
      // Arrange
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      const ws = mockWsInstances[0];

      // Act - simulate successful connection
      await act(async () => {
        ws.readyState = 1; // OPEN
        ws.onmessage?.({ data: JSON.stringify({ type: 'started' }) });
      });

      // Assert
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });

    it('writes terminal output data to the terminal', async () => {
      // Arrange
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      const ws = mockWsInstances[0];

      // Act - simulate terminal output (non-JSON string)
      await act(async () => {
        ws.onmessage?.({ data: '$ ' });
      });

      // Assert
      expect(mockTerminalInstance.write).toHaveBeenCalledWith('$ ');
    });
  });

  describe('cleanup', () => {
    it('disposes terminal on unmount', () => {
      // Arrange
      const { unmount } = render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Act
      unmount();

      // Assert
      expect(mockTerminalInstance.dispose).toHaveBeenCalled();
    });

    it('clears terminal content before disposing on unmount', () => {
      // Arrange
      const { unmount } = render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Act
      unmount();

      // Assert - clear is called before dispose
      const clearOrder = mockTerminalInstance.clear.mock.invocationCallOrder[0];
      const disposeOrder = mockTerminalInstance.dispose.mock.invocationCallOrder[0];
      expect(clearOrder).toBeLessThan(disposeOrder);
    });

    it('closes WebSocket on unmount', async () => {
      // Arrange
      const { unmount } = render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      // Act
      unmount();

      // Assert
      expect(mockWsInstances[0].close).toHaveBeenCalled();
    });
  });

  describe('(StrictMode regression) re-initializes after remount', () => {
    it('creates a new Terminal on second mount (no initializedRef guard)', () => {
      // This test verifies the fix for the StrictMode bug where
      // initializedRef prevented the terminal from re-initializing
      // after React unmounts and remounts the component in development.

      // Arrange - first mount
      const { unmount } = render(
        <XTermTerminal shell="/bin/zsh" scrollback={1000} />,
      );
      expect(mockTerminalInstance.open).toHaveBeenCalled();

      // Act - simulate StrictMode: unmount then fresh mount
      unmount();

      // Clear mock call counts after first lifecycle
      mockTerminalInstance.open.mockClear();
      mockTerminalInstance.dispose.mockClear();
      mockTerminalInstance.clear.mockClear();

      // Fresh render (simulates remount — rerender doesn't work after unmount)
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      // Assert - a new Terminal should be created on remount
      // (previously, initializedRef blocked this and terminal stayed "idle")
      expect(mockTerminalInstance.open).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('transitions to "error" on WebSocket error', async () => {
      // Arrange
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      const ws = mockWsInstances[0];

      // Act
      await act(async () => {
        ws.onerror?.();
      });

      // Assert
      expect(screen.getByText('Error')).toBeInTheDocument();
    });

    it('shows reconnect button on error', async () => {
      // Arrange
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      const ws = mockWsInstances[0];

      // Act
      await act(async () => {
        ws.onerror?.();
      });

      // Assert
      expect(screen.getByText('Reconnect')).toBeInTheDocument();
    });

    it('transitions to "disconnected" on PTY exit', async () => {
      // Arrange
      render(<XTermTerminal shell="/bin/zsh" scrollback={1000} />);

      await act(async () => {
        await flushRAF();
      });

      const ws = mockWsInstances[0];

      // Act
      await act(async () => {
        ws.onmessage?.({ data: JSON.stringify({ type: 'exit', code: 0 }) });
      });

      // Assert
      expect(screen.getByText('Disconnected')).toBeInTheDocument();
    });
  });

  describe('onTerminalReady callback', () => {
    it('calls onTerminalReady with terminal actions after mount', () => {
      // Arrange
      const onTerminalReady = vi.fn();

      // Act
      render(
        <XTermTerminal
          shell="/bin/zsh"
          scrollback={1000}
          onTerminalReady={onTerminalReady}
        />,
      );

      // Assert
      expect(onTerminalReady).toHaveBeenCalledOnce();
      const actions = onTerminalReady.mock.calls[0][0];
      expect(actions).toHaveProperty('clear');
      expect(actions).toHaveProperty('reset');
      expect(actions).toHaveProperty('write');
      expect(actions).toHaveProperty('copy');
      expect(actions).toHaveProperty('paste');
      expect(actions).toHaveProperty('reconnect');
    });

    it('clear action calls terminal.clear()', () => {
      // Arrange
      const onTerminalReady = vi.fn();
      render(
        <XTermTerminal
          shell="/bin/zsh"
          scrollback={1000}
          onTerminalReady={onTerminalReady}
        />,
      );
      const actions = onTerminalReady.mock.calls[0][0];

      // Act
      actions.clear();

      // Assert
      expect(mockTerminalInstance.clear).toHaveBeenCalled();
    });

    it('reset action calls terminal.reset()', () => {
      // Arrange
      const onTerminalReady = vi.fn();
      render(
        <XTermTerminal
          shell="/bin/zsh"
          scrollback={1000}
          onTerminalReady={onTerminalReady}
        />,
      );
      const actions = onTerminalReady.mock.calls[0][0];

      // Act
      actions.reset();

      // Assert
      expect(mockTerminalInstance.reset).toHaveBeenCalled();
    });

    it('write action calls terminal.write()', () => {
      // Arrange
      const onTerminalReady = vi.fn();
      render(
        <XTermTerminal
          shell="/bin/zsh"
          scrollback={1000}
          onTerminalReady={onTerminalReady}
        />,
      );
      const actions = onTerminalReady.mock.calls[0][0];

      // Act
      actions.write('hello');

      // Assert
      expect(mockTerminalInstance.write).toHaveBeenCalledWith('hello');
    });

    it('onConnectionChange is called with "connecting" on WebSocket creation', async () => {
      // Arrange
      const onConnectionChange = vi.fn();
      render(
        <XTermTerminal
          shell="/bin/zsh"
          scrollback={1000}
          onConnectionChange={onConnectionChange}
        />,
      );

      await act(async () => {
        await flushRAF();
      });

      // Assert
      expect(onConnectionChange).toHaveBeenCalledWith('connecting');
    });
  });
});