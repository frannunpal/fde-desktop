import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';
import { appendDirtyIndicator } from '../../../hooks/useMenuBarUtils';
import {
  createExitMenuItem,
  createDivider,
  createFileMenu,
} from '../../../hooks/menuBarItemFactory';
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
      createFileMenu(t, [
        {
          type: 'item' as const,
          label: t('actions.discard'),
          icon: 'FcCancel',
          onClick: () => discard?.(),
          disabled: !isDirty,
        },
        createDivider(),
        createExitMenuItem(onExit, t),
      ]),
    ];

    return appendDirtyIndicator(items, isDirty);
  }, [t, isDirty, discard, onExit]);
};
