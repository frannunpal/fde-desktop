import { type FC, memo } from 'react';
import AppMenuBar from '@presentation/Components/AppMenuBar/AppMenuBar';
import { useMenuEditMenuBarElements } from './useMenuEditMenuBar';
import type { MenuBarComponentProps } from '@/Shared/Interfaces/IWindowContentProps';

export const MenuEditMenuBar: FC<MenuBarComponentProps> = memo(
  ({ windowId, contentData, onExit }) => {
    const elements = useMenuEditMenuBarElements({
      windowId,
      contentData,
      onExit,
    });

    return <AppMenuBar elements={elements} />;
  },
);

MenuEditMenuBar.displayName = 'MenuEditMenuBar';
