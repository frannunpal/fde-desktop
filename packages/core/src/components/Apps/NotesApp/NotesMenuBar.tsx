import type { FC } from 'react';
import type { MenuBarComponentProps } from '../../../interfaces/IWindowContentProps';
import { useNotesMenuBarElements } from './useNotesMenuBar';
import AppMenuBar from '../../AppMenuBar/AppMenuBar';

export const NotesMenuBar: FC<MenuBarComponentProps> = ({ windowId, contentData, onExit }) => {
  const elements = useNotesMenuBarElements({
    windowId,
    contentData,
    onExit,
  });
  return <AppMenuBar elements={elements} />;
};
