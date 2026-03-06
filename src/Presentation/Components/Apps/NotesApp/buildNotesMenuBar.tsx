import { createElement } from 'react';
import i18n from 'i18next';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';
import DirtyIndicator from '@presentation/Components/Shared/DirtyIndicator/DirtyIndicator';

export const buildNotesMenuBar = (
  onNew: () => void,
  onOpen: () => void,
  onSave: () => void,
  onSaveAs: () => void,
  onExit: () => void,
  isDirty: boolean,
): AppMenuElement[] => [
  {
    type: 'menu',
    label: i18n.t('common:menu.file'),
    items: [
      { type: 'item', label: i18n.t('common:actions.new'), icon: 'FcEditImage', onClick: onNew },
      {
        type: 'item',
        label: i18n.t('common:actions.open'),
        icon: 'FcOpenedFolder',
        onClick: onOpen,
      },
      { type: 'divider' },
      {
        type: 'item',
        label: i18n.t('common:actions.save'),
        icon: 'FcInspection',
        onClick: onSave,
        disabled: !isDirty,
      },
      {
        type: 'item',
        label: i18n.t('common:actions.saveAs'),
        icon: 'FcDeployment',
        onClick: onSaveAs,
      },
      { type: 'divider' },
      { type: 'item', label: i18n.t('common:actions.exit'), icon: 'FcLeft', onClick: onExit },
    ],
    rightSection: isDirty ? createElement(DirtyIndicator) : undefined,
  },
];
