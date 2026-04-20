import { type FC, useEffect, useRef, useState, useCallback } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { ClipboardAddon } from '@xterm/addon-clipboard';
import classes from './Terminal.module.css';
import '@xterm/xterm/css/xterm.css';

interface TerminalActions {
  clear: () => void;
  reset: () => void;
  write: (data: string) => void;
  copy: () => Promise<void>;
  paste: () => Promise<void>;
  reconnect: () => void;
}

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

interface XTermTerminalProps {
  shell: string;
  scrollback: number;
  onTerminalReady?: (actions: TerminalActions) => void;
  onConnectionChange?: (status: ConnectionStatus) => void;
}

const MAX_RETRIES = 5;
const BASE_RETRY_DELAY_MS = 1000;

const XTermTerminal: FC<XTermTerminalProps> = ({
  shell,
  scrollback,
  onTerminalReady,
  onConnectionChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const clipboardAddonRef = useRef<ClipboardAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef(0);
  const mountedRef = useRef(false);
  const connectingRef = useRef(false);
  const shellRef = useRef(shell);
  const abortControllerRef = useRef<AbortController | null>(null);
  const connectRef = useRef<() => void>(() => {});
  const reconnectRef = useRef<() => void>(() => {});

  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [canReconnect, setCanReconnect] = useState(false);

  const onTerminalReadyRef = useRef(onTerminalReady);
  const onConnectionChangeRef = useRef(onConnectionChange);

  // Keep refs in sync
  useEffect(() => {
    onTerminalReadyRef.current = onTerminalReady;
  }, [onTerminalReady]);

  useEffect(() => {
    onConnectionChangeRef.current = onConnectionChange;
  }, [onConnectionChange]);

  useEffect(() => {
    shellRef.current = shell;
  }, [shell]);

  const updateStatus = useCallback((newStatus: ConnectionStatus) => {
    if (!mountedRef.current) return;
    setStatus(newStatus);
    onConnectionChangeRef.current?.(newStatus);
  }, []);

  const disconnect = useCallback(() => {
    // Cancel pending reconnection attempts
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    const ws = wsRef.current;
    if (ws) {
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        try {
          ws.send(JSON.stringify({ type: 'kill' }));
        } catch {
          // Ignore
        }
        ws.close();
      }
    }
    connectingRef.current = false;
  }, []);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    if (connectingRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    connectingRef.current = true;

    // Create AbortController for this connection attempt
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/pty`;

    console.log(`[XTermTerminal] Connecting (attempt ${retryCountRef.current + 1}/${MAX_RETRIES})`);
    updateStatus('connecting');

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) return;
      console.log('[XTermTerminal] WebSocket opened');
    };

    ws.onmessage = event => {
      if (!mountedRef.current) return;
      if (typeof event.data !== 'string') return;

      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case 'ready':
            console.log('[XTermTerminal] Server ready, sending start');
            ws.send(
              JSON.stringify({
                type: 'start',
                shell: shellRef.current,
                cwd: '/app/workspace',
                cols: terminalRef.current?.cols || 80,
                rows: terminalRef.current?.rows || 24,
              }),
            );
            break;

          case 'started':
            console.log('[XTermTerminal] PTY started');
            retryCountRef.current = 0;
            connectingRef.current = false;
            setCanReconnect(false);
            updateStatus('connected');
            break;

          case 'exit':
            console.log('[XTermTerminal] PTY exited:', data.code);
            wsRef.current = null;
            connectingRef.current = false;
            updateStatus('disconnected');
            setCanReconnect(true);
            break;

          case 'error':
            console.error('[XTermTerminal] Server error:', data.message);
            connectingRef.current = false;
            updateStatus('error');
            setCanReconnect(true);
            break;
        }
      } catch {
        // Not JSON - terminal output
        if (terminalRef.current) {
          terminalRef.current.write(event.data);
        }
      }
    };

    ws.onclose = () => {
      if (!mountedRef.current || abortController.signal.aborted) return;
      console.log('[XTermTerminal] WebSocket closed');
      wsRef.current = null;
      connectingRef.current = false;

      if (retryCountRef.current < MAX_RETRIES) {
        retryCountRef.current++;
        const delay = BASE_RETRY_DELAY_MS * Math.pow(2, retryCountRef.current - 1);
        console.log(`[XTermTerminal] Retrying in ${delay}ms`);
        setTimeout(() => {
          if (mountedRef.current && !wsRef.current && !abortController.signal.aborted) {
            connectRef.current();
          }
        }, delay);
      } else {
        updateStatus('disconnected');
        setCanReconnect(true);
      }
    };

    ws.onerror = () => {
      if (!mountedRef.current) return;
      console.error('[XTermTerminal] WebSocket error');
      connectingRef.current = false;
      ws.close();
      updateStatus('error');
      setCanReconnect(true);
    };
  }, [updateStatus]);

  const reconnect = useCallback(() => {
    console.log('[XTermTerminal] Reconnect triggered');
    retryCountRef.current = 0;
    setCanReconnect(false);
    disconnect();
    setTimeout(() => connectRef.current(), 100);
  }, [disconnect]);

  // Keep refs in sync with callbacks
  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    reconnectRef.current = reconnect;
  }, [reconnect]);

  // Initialize terminal and connect once on mount
  useEffect(() => {
    mountedRef.current = true;

    if (!containerRef.current) return undefined;

    const terminal = new Terminal({
      fontFamily:
        "'Operator Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
      fontSize: 14,
      theme: {
        background: '#1e1e1e',
        foreground: '#d4d4d4',
        cursor: '#ffffff',
        selectionBackground: '#264f78',
      },
      cursorStyle: 'underline',
      cursorBlink: true,
      scrollback,
    });

    const fitAddon = new FitAddon();
    const clipboardAddon = new ClipboardAddon();
    terminal.loadAddon(fitAddon);
    terminal.loadAddon(clipboardAddon);
    terminal.open(containerRef.current);
    fitAddon.fit();

    terminalRef.current = terminal;
    fitAddonRef.current = fitAddon;
    clipboardAddonRef.current = clipboardAddon;

    // Handle terminal input
    terminal.onData(data => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'input', data }));
      }
    });

    // Handle resize
    terminal.onResize(({ cols, rows }) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'resize', cols, rows }));
      }
    });

    // Notify parent
    onTerminalReadyRef.current?.({
      clear: () => terminal.clear(),
      reset: () => terminal.reset(),
      write: (data: string) => terminal.write(data),
      copy: async () => {
        const selection = terminal.getSelection();
        console.log('[XTermTerminal] Copy called, selection length:', selection?.length ?? 0);

        if (!selection) {
          console.log('[XTermTerminal] No selection to copy');
          return;
        }

        try {
          // Check if clipboard API is available (requires secure context)
          if (!navigator.clipboard) {
            console.warn('[XTermTerminal] Clipboard API not available (non-secure context?)');
            fallbackCopy(selection);
            return;
          }

          await navigator.clipboard.writeText(selection);
          console.log('[XTermTerminal] Copied to clipboard successfully');
        } catch (err) {
          console.error('[XTermTerminal] Clipboard write failed:', err);
          // Fallback for non-secure contexts or permission denied
          fallbackCopy(selection);
        }
      },
      paste: async () => {
        console.log('[XTermTerminal] Paste called');

        try {
          if (!navigator.clipboard) {
            console.warn('[XTermTerminal] Clipboard API not available');
            return;
          }

          const text = await navigator.clipboard.readText();
          console.log('[XTermTerminal] Paste text length:', text.length);
          terminal.paste(text);
        } catch (err) {
          console.error('[XTermTerminal] Paste failed:', err);
        }
      },
      reconnect: () => reconnectRef.current(),
    });

    // Connect after terminal is ready
    requestAnimationFrame(() => {
      if (mountedRef.current) {
        connectRef.current();
      }
    });

    // Cleanup
    return () => {
      console.log('[XTermTerminal] Cleanup');
      mountedRef.current = false;

      // Cancel pending reconnection attempts
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;

      // Clear terminal content before dispose
      if (terminalRef.current) {
        terminalRef.current.clear();
      }

      disconnect();
      terminal.dispose();
      terminalRef.current = null;
      fitAddonRef.current = null;
      clipboardAddonRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update scrollback
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.options.scrollback = scrollback;
    }
  }, [scrollback]);

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return undefined;

    const observer = new ResizeObserver(() => {
      fitAddonRef.current?.fit();
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={classes.terminalContainer}>
      <div className={classes.terminalWrapper}>
        <div ref={containerRef} className={classes.terminal} data-testid="xterm-terminal" />
      </div>
      <div className={classes.statusBar}>
        <span className={classes.statusIndicator} data-status={status}>
          {status === 'idle' && '○'}
          {status === 'connecting' && '●'}
          {status === 'connected' && '●'}
          {status === 'disconnected' && '○'}
          {status === 'error' && '●'}
        </span>
        <span className={classes.statusText}>
          {status === 'idle' && 'Idle'}
          {status === 'connecting' && 'Connecting...'}
          {status === 'connected' && 'Connected'}
          {status === 'disconnected' && 'Disconnected'}
          {status === 'error' && 'Error'}
        </span>
        {canReconnect && (
          <button onClick={reconnect} className={classes.reconnectButton}>
            Reconnect
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Fallback copy function for non-secure contexts or when clipboard API fails.
 * Uses deprecated execCommand but works in more contexts.
 */
function fallbackCopy(text: string): void {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  try {
    const success = document.execCommand('copy');
    console.log('[XTermTerminal] Fallback copy result:', success ? 'success' : 'failed');
  } catch (err) {
    console.error('[XTermTerminal] Fallback copy failed:', err);
  } finally {
    document.body.removeChild(textarea);
  }
}

export default XTermTerminal;
