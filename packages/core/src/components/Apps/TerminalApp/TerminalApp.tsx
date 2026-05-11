import { type FC, useEffect, useCallback, useRef, useState } from 'react';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import { getRuntime } from '../../../utils/getRuntime';
import { useScrollback, useShell, useTerminalStore } from './terminalStore';
import XTermTerminal from './XTermTerminal';
import TerminalNotSupported from './TerminalNotSupported';

interface TerminalActions {
  clear: () => void;
  reset: () => void;
  write: (data: string) => void;
  copy: () => void;
  paste: () => void;
  reconnect: () => void;
}

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

interface ShellInfo {
  default: string;
  available: string[];
}

const TerminalApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const win = window;
  const windowId = win?.id ?? '';
  const runtime = getRuntime();

  const scrollback = useScrollback(windowId);
  const storedShell = useShell(windowId);
  const { setScrollback, setShell, reset } = useTerminalStore();

  const terminalActionsRef = useRef<TerminalActions | null>(null);
  const hasNotifiedRef = useRef(false);
  const hasFetchedShellRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [shellInfo, setShellInfo] = useState<ShellInfo | null>(null);

  // Fetch shell info on mount (docker only)
  useEffect(() => {
    if (runtime !== 'docker' || hasFetchedShellRef.current) return;
    hasFetchedShellRef.current = true;

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const fetchShellInfo = async () => {
      try {
        const response = await fetch('/api/shell', { signal: abortController.signal });
        if (!abortController.signal.aborted && response.ok) {
          const info: ShellInfo = await response.json();
          setShellInfo(info);
          // Set default shell if not already set
          if (!storedShell || storedShell === '/bin/zsh') {
            setShell(windowId, info.default);
          }
        }
      } catch (err) {
        if (abortController.signal.aborted) return;
        console.error('[TerminalApp] Failed to fetch shell info:', err);
        // Fallback to stored or default
        if (!storedShell) {
          setShell(windowId, '/bin/zsh');
        }
      }
    };

    fetchShellInfo();

    return () => {
      abortController.abort();
      abortControllerRef.current = null;
    };
  }, [runtime, storedShell, setShell, windowId]);

  useEffect(() => {
    reset(windowId);
  }, [windowId, reset]);

  const handleTerminalReady = useCallback((actions: TerminalActions) => {
    terminalActionsRef.current = actions;
  }, []);

  const handleConnectionChange = useCallback((status: ConnectionStatus) => {
    setConnectionStatus(status);
  }, []);

  // Notify parent of initial state
  useEffect(() => {
    if (!hasNotifiedRef.current && notifyReady) {
      hasNotifiedRef.current = true;
      notifyReady({
        ...(win?.contentData ?? {}),
        clear: () => terminalActionsRef.current?.clear(),
        reset: () => terminalActionsRef.current?.reset(),
        copy: () => terminalActionsRef.current?.copy(),
        paste: () => terminalActionsRef.current?.paste(),
        reconnect: () => terminalActionsRef.current?.reconnect(),
        setScrollback: (value: number) => setScrollback(windowId, value),
        setShell: (value: string) => setShell(windowId, value),
        connectionStatus,
      });
    }
  }, [notifyReady, setScrollback, setShell, windowId, win?.contentData, connectionStatus]);

  // Notify parent when connection status changes
  useEffect(() => {
    if (hasNotifiedRef.current && notifyReady) {
      notifyReady({
        ...(win?.contentData ?? {}),
        connectionStatus,
      });
    }
  }, [connectionStatus, notifyReady, win?.contentData]);

  if (runtime !== 'docker') {
    return <TerminalNotSupported />;
  }

  // Use stored shell, or shellInfo default, or fallback
  const activeShell = storedShell || shellInfo?.default || '/bin/zsh';

  return (
    <XTermTerminal
      shell={activeShell}
      scrollback={scrollback}
      onTerminalReady={handleTerminalReady}
      onConnectionChange={handleConnectionChange}
    />
  );
};

export default TerminalApp;
