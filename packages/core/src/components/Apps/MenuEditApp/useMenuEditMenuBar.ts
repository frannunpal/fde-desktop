import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';
import { appendDirtyIndicator } from '../../../hooks/useMenuBarUtils';
import {
  createSaveMenuItem,
  createExitMenuItem,
  createDivider,
  createFileMenu,
} from '../../../hooks/menuBarItemFactory';
import { useIsDirty } from './menuEditStore';

interface UseMenuEditMenuBarOptions {
  windowId: string;
  contentData?: Record<string, unknown>;
  onExit: () => void;
}

export const useMenuEditMenuBarElements = (
  options: UseMenuEditMenuBarOptions,
): AppMenuElement[] => {
  const { windowId, contentData, onExit } = options;
  const { t } = useTranslation('menuedit');
  const { t: tCommon } = useTranslation('common');

  const isDirty = useIsDirty(windowId);

  const createFolder = contentData?.createFolder as (() => void) | undefined;
  const save = contentData?.save as (() => void) | undefined;
  const discard = contentData?.discard as (() => void) | undefined;

  return useMemo(() => {
    const items: AppMenuElement[] = [
      createFileMenu(tCommon, [
        {
          type: 'item' as const,
          label: t('newFolder'),
          icon: 'FcPlus',
          onClick: () => createFolder?.(),
        },
        createDivider(),
        createSaveMenuItem(() => save?.(), tCommon, !isDirty),
        {
          type: 'item' as const,
          label: tCommon('actions.discard'),
          icon: 'FcCancel',
          onClick: () => discard?.(),
          disabled: !isDirty,
        },
        createDivider(),
        createExitMenuItem(onExit, tCommon),
      ]),
    ];

    return appendDirtyIndicator(items, isDirty);
  }, [t, tCommon, isDirty, createFolder, save, discard, onExit]);
};
