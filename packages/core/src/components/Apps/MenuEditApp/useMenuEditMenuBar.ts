import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';
import { appendDirtyIndicator } from '../../../hooks/useMenuBarUtils';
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
      {
        type: 'menu' as const,
        label: tCommon('menu.file'),
        items: [
          {
            type: 'item' as const,
            label: t('newFolder'),
            icon: 'FcPlus',
            onClick: () => createFolder?.(),
          },
          { type: 'divider' as const },
          {
            type: 'item' as const,
            label: tCommon('actions.save'),
            icon: 'FcInspection',
            onClick: () => save?.(),
            disabled: !isDirty,
          },
          {
            type: 'item' as const,
            label: tCommon('actions.discard'),
            icon: 'FcCancel',
            onClick: () => discard?.(),
            disabled: !isDirty,
          },
          { type: 'divider' as const },
          {
            type: 'item' as const,
            label: tCommon('actions.exit'),
            icon: 'FcLeft',
            onClick: onExit,
          },
        ],
      },
    ];

    return appendDirtyIndicator(items, isDirty);
  }, [t, tCommon, isDirty, createFolder, save, discard, onExit]);
};
