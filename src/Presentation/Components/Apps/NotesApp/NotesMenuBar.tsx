import type { FC } from 'react';
import type { MenuBarComponentProps } from '@fde-desktop/fde-core';
import { useNotesMenuBarElements } from './useNotesMenuBar';
import { AppMenuBar } from '@fde-desktop/fde-core';

export const NotesMenuBar: FC<MenuBarComponentProps> = ({ windowId, contentData, onExit }) => {
  const elements = useNotesMenuBarElements({
    windowId,
    contentData,
    onExit,
  });
  return <AppMenuBar elements={elements} />;
};
