import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';
import { appendDirtyIndicator } from '@/Shared/Hooks/useMenuBarUtils';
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
      {
        type: 'menu' as const,
        label: t('menu.file'),
        items: [
          {
            type: 'item' as const,
            label: t('actions.new'),
            icon: 'FcEditImage',
            onClick: () => actions?.new?.(),
          },
          {
            type: 'item' as const,
            label: t('actions.open'),
            icon: 'FcOpenedFolder',
            onClick: () => setPickerOpen?.(),
          },
          { type: 'divider' as const },
          {
            type: 'item' as const,
            label: t('actions.save'),
            icon: 'FcInspection',
            onClick: () => actions?.save?.(),
            disabled: !isDirty,
          },
          {
            type: 'item' as const,
            label: t('actions.saveAs'),
            icon: 'FcDeployment',
            onClick: () => actions?.saveAs?.(),
          },
          { type: 'divider' as const },
          {
            type: 'item' as const,
            label: t('actions.exit'),
            icon: 'FcLeft',
            onClick: onExit,
          },
        ],
      },
    ];

    return appendDirtyIndicator(items, isDirty);
  }, [t, actions, setPickerOpen, isDirty, onExit]);
};
