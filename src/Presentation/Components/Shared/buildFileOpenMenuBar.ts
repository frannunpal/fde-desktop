import i18n from 'i18next';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';

export interface FileOpenMenuBarOptions {
  onOpenPicker: () => void;
  onExit: () => void;
}

export const buildFileOpenMenuBar = (
  onOpenPicker: (() => void) | FileOpenMenuBarOptions,
  onExit?: () => void,
): AppMenuElement[] => {
  const options: FileOpenMenuBarOptions =
    typeof onOpenPicker === 'function' ? { onOpenPicker, onExit: onExit! } : onOpenPicker;

  return [
    {
      type: 'menu',
      label: i18n.t('common:menu.file'),
      items: [
        {
          type: 'item',
          label: i18n.t('common:actions.open'),
          icon: 'FcOpenedFolder',
          onClick: options.onOpenPicker,
        },
        { type: 'divider' },
        {
          type: 'item',
          label: i18n.t('common:actions.exit'),
          icon: 'FcLeft',
          onClick: options.onExit,
        },
      ],
    },
  ];
};
