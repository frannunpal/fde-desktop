import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';
import { appendDirtyIndicator } from '../../../hooks/useMenuBarUtils';
import {
  createNewMenuItem,
  createOpenMenuItem,
  createSaveMenuItem,
  createSaveAsMenuItem,
  createExitMenuItem,
  createDivider,
  createFileMenu,
} from '../../../hooks/menuBarItemFactory';
import { useIsDirty } from './notesStore';
import type { NotesAppActions } from './NotesApp';

interface UseNotesMenuBarOptions {
  windowId: string;
  contentData?: Record<string, unknown>;
  onExit: () => void;
}

export const useNotesMenuBarElements = (options: UseNotesMenuBarOptions): AppMenuElement[] => {
  const { windowId, contentData, onExit } = options;
  const { t } = useTranslation('common');

  const isDirty = useIsDirty(windowId);

  const actions = contentData?.actions as NotesAppActions | undefined;
  const setPickerOpen = contentData?.setPickerOpen as (() => void) | undefined;

  return useMemo(() => {
    const items: AppMenuElement[] = [
      createFileMenu(t, [
        createNewMenuItem(() => actions?.new?.(), t),
        createOpenMenuItem(() => setPickerOpen?.(), t),
        createDivider(),
        createSaveMenuItem(() => actions?.save?.(), t, !isDirty),
        createSaveAsMenuItem(() => actions?.saveAs?.(), t),
        createDivider(),
        createExitMenuItem(onExit, t),
      ]),
    ];

    return appendDirtyIndicator(items, isDirty);
  }, [t, actions, setPickerOpen, isDirty, onExit]);
};
