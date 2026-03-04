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
      label: 'File',
      items: [
        { type: 'item', label: 'Open', icon: 'FcOpenedFolder', onClick: options.onOpenPicker },
        { type: 'divider' },
        { type: 'item', label: 'Exit', icon: 'FcLeft', onClick: options.onExit },
      ],
    },
  ];
};
