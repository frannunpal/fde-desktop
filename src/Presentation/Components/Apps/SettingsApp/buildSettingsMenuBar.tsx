import { createElement } from 'react';
import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';
import DirtyIndicator from '@presentation/Components/Shared/DirtyIndicator/DirtyIndicator';

export const buildSettingsMenuBar = (
  onDiscard: () => void,
  onExit: () => void,
  isDirty: boolean,
): AppMenuElement[] => [
  {
    type: 'menu',
    label: 'File',
    items: [
      {
        type: 'item',
        label: 'Discard Changes',
        icon: 'FcCancel',
        onClick: onDiscard,
        disabled: !isDirty,
      },
      { type: 'divider' },
      { type: 'item', label: 'Exit', icon: 'FcLeft', onClick: onExit },
    ],
    rightSection: isDirty ? createElement(DirtyIndicator) : undefined,
  },
];
