import { type FC, memo } from 'react';
import { AppMenuBar } from '@fde-desktop/fde-core';
import { useMenuEditMenuBarElements } from './useMenuEditMenuBar';
import type { MenuBarComponentProps } from '@fde-desktop/fde-core';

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
