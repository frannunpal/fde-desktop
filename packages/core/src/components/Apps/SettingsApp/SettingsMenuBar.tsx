import type { FC } from 'react';
import type { MenuBarComponentProps } from '../../../interfaces/IWindowContentProps';
import { useSettingsMenuBarElements } from './useSettingsMenuBar';
import AppMenuBar from '../../AppMenuBar/AppMenuBar';

export const SettingsMenuBar: FC<MenuBarComponentProps> = ({ windowId, contentData, onExit }) => {
  const elements = useSettingsMenuBarElements({
    windowId,
    contentData,
    onExit,
  });
  return <AppMenuBar elements={elements} />;
};
