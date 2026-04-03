import type { FC } from 'react';
import type { MenuBarComponentProps } from '@fde-desktop/fde-core';
import { useSettingsMenuBarElements } from './useSettingsMenuBar';
import { AppMenuBar } from '@fde-desktop/fde-core';

export const SettingsMenuBar: FC<MenuBarComponentProps> = ({ windowId, contentData, onExit }) => {
  const elements = useSettingsMenuBarElements({
    windowId,
    contentData,
    onExit,
  });
  return <AppMenuBar elements={elements} />;
};
