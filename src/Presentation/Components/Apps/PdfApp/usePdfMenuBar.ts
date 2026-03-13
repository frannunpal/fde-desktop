import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';

interface UsePdfMenuBarOptions {
  windowId: string;
  contentData?: Record<string, unknown>;
  onExit: () => void;
}

export const usePdfMenuBarElements = (options: UsePdfMenuBarOptions): AppMenuElement[] => {
  const { contentData, onExit } = options;
  const { t } = useTranslation('common');

  const setPickerOpen = contentData?.setPickerOpen as (() => void) | undefined;

  return useMemo(() => {
    return [
      {
        type: 'menu' as const,
        label: t('menu.file'),
        items: [
          {
            type: 'item' as const,
            label: t('actions.open'),
            icon: 'FcOpenedFolder',
            onClick: () => setPickerOpen?.(),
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
  }, [t, setPickerOpen, onExit]);
};
