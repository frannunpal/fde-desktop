import { type FC, memo } from 'react';
import AppMenuBar from '../../AppMenuBar/AppMenuBar';
import { useMenuEditMenuBarElements } from './useMenuEditMenuBar';
import type { MenuBarComponentProps } from '../../../interfaces/IWindowContentProps';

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
