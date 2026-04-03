import { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useScrollback, useShell, useTerminalStore } from './terminalStore';

const SHELL_OPTIONS = [
  { value: '/bin/sh', label: 'sh' },
  { value: '/bin/zsh', label: 'zsh' },
];

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseTerminalMenuBarOptions {
  windowId: string;
  onExit: () => void;
  clear?: () => void;
  reset?: () => void;
  copy?: () => void;
  paste?: () => void;
  reconnect?: () => void;
  connectionStatus?: ConnectionStatus;
}

export const useTerminalMenuBarElements = (
  options: UseTerminalMenuBarOptions,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any => {
  const {
    windowId,
    onExit,
    clear,
    reset,
    copy,
    paste,
    reconnect,
    connectionStatus = 'idle',
  } = options;
  const { t } = useTranslation('common');
  const { t: tApps } = useTranslation('apps');

  const scrollback = useScrollback(windowId);
  const shell = useShell(windowId);

  const setScrollback = useTerminalStore(s => s.setScrollback);
  const setShell = useTerminalStore(s => s.setShell);

  const handleScrollbackChange = useCallback(
    (value: number) => setScrollback(windowId, value),
    [windowId, setScrollback],
  );

  const handleShellChange = useCallback(
    (value: string) => setShell(windowId, value),
    [windowId, setShell],
  );

  const isConnected = connectionStatus === 'connected';

  return useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const menuItems: any[] = [
      {
        type: 'item' as const,
        label: tApps('terminal.menu.copy'),
        icon: 'FcCopy',
        onClick: copy ?? (() => {}),
        disabled: !isConnected,
      },
      {
        type: 'item' as const,
        label: tApps('terminal.menu.paste'),
        icon: 'FcPaste',
        onClick: paste ?? (() => {}),
        disabled: !isConnected,
      },
      { type: 'divider' as const },
      {
        type: 'item' as const,
        label: tApps('terminal.menu.clear'),
        icon: 'FcClear',
        onClick: clear ?? (() => {}),
        disabled: !isConnected,
      },
      {
        type: 'item' as const,
        label: tApps('terminal.menu.reset'),
        icon: 'FcSynchronize',
        onClick: reset ?? (() => {}),
        disabled: !isConnected,
      },
    ];

    // Add reconnect button if not connected
    if (!isConnected && reconnect) {
      menuItems.push({ type: 'divider' as const });
      menuItems.push({
        type: 'item' as const,
        label: tApps('terminal.menu.reconnect'),
        icon: 'FcSynchronize',
        onClick: reconnect,
      });
    }

    menuItems.push({ type: 'divider' as const });
    menuItems.push({
      type: 'item' as const,
      label: t('actions.exit'),
      icon: 'FcLeave',
      onClick: onExit,
    });

    return [
      {
        type: 'menu' as const,
        label: t('menu.edit'),
        items: menuItems,
      },
      {
        type: 'number-input' as const,
        label: tApps('terminal.scrollback'),
        value: scrollback,
        onChange: handleScrollbackChange,
        min: 100,
        max: 50000,
        step: 100,
        placeholder: '5000',
      },
      {
        type: 'select' as const,
        label: tApps('terminal.shell'),
        options: SHELL_OPTIONS,
        value: shell,
        onChange: handleShellChange,
      },
    ];
  }, [
    t,
    tApps,
    onExit,
    clear,
    reset,
    copy,
    paste,
    reconnect,
    isConnected,
    scrollback,
    shell,
    handleScrollbackChange,
    handleShellChange,
  ]);
};
