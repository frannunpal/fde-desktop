import type { AppMenuElement } from '@/Shared/Interfaces/IAppMenuElement';

export const buildMenuEditMenuBar = (onClose: () => void): AppMenuElement[] => [
  {
    type: 'menu',
    label: 'File',
    icon: 'FcFile',
    items: [
      { type: 'item', label: 'New Folder', icon: 'FcPlus', onClick: () => {} },
      { type: 'divider' },
      { type: 'item', label: 'Close', icon: 'FcClose', onClick: onClose },
    ],
  },
];
