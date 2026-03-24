import { type FC, memo } from 'react';
import AppMenuBar from '@presentation/Components/AppMenuBar/AppMenuBar';
import { useTerminalMenuBarElements } from './useTerminalMenuBar';
import type { MenuBarComponentProps } from '@/Shared/Interfaces/IWindowContentProps';

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

export const TerminalMenuBar: FC<MenuBarComponentProps> = memo(
  ({ windowId, contentData, onExit }) => {
    const elements = useTerminalMenuBarElements({
      windowId,
      onExit,
      clear: contentData?.clear as (() => void) | undefined,
      reset: contentData?.reset as (() => void) | undefined,
      copy: contentData?.copy as (() => void) | undefined,
      paste: contentData?.paste as (() => void) | undefined,
      reconnect: contentData?.reconnect as (() => void) | undefined,
      connectionStatus: contentData?.connectionStatus as ConnectionStatus | undefined,
    });

    return <AppMenuBar elements={elements} />;
  },
);

TerminalMenuBar.displayName = 'TerminalMenuBar';
