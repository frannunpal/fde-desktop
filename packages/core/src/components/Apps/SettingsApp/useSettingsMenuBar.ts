import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';
import { appendDirtyIndicator } from '../../../hooks/useMenuBarUtils';
import { useIsDirty } from './settingsAppStore';

interface UseSettingsMenuBarOptions {
  windowId: string;
  contentData?: Record<string, unknown>;
  onExit: () => void;
}

export const useSettingsMenuBarElements = (
  options: UseSettingsMenuBarOptions,
): AppMenuElement[] => {
  const { windowId, contentData, onExit } = options;
  const { t } = useTranslation('common');

  const isDirty = useIsDirty(windowId);

  const discard = contentData?.discard as (() => void) | undefined;

  return useMemo(() => {
    const items: AppMenuElement[] = [
      {
        type: 'menu' as const,
        label: t('menu.file'),
        items: [
          {
            type: 'item' as const,
            label: t('actions.discard'),
            icon: 'FcCancel',
            onClick: () => discard?.(),
            disabled: !isDirty,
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
  }, [t, isDirty, discard, onExit]);
};
