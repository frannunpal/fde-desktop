import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';
import {
  createOpenMenuItem,
  createExitMenuItem,
  createDivider,
  createFileMenu,
} from '../../../hooks/menuBarItemFactory';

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
      createFileMenu(t, [
        createOpenMenuItem(() => setPickerOpen?.(), t),
        createDivider(),
        createExitMenuItem(onExit, t),
      ]),
    ];
  }, [t, setPickerOpen, onExit]);
};
