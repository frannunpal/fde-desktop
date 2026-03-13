import type { FC } from 'react';
import type { MenuBarComponentProps } from '@/Shared/Interfaces/IWindowContentProps';
import { useSettingsMenuBarElements } from './useSettingsMenuBar';
import AppMenuBar from '@presentation/Components/AppMenuBar/AppMenuBar';

export const SettingsMenuBar: FC<MenuBarComponentProps> = ({ windowId, contentData, onExit }) => {
  const elements = useSettingsMenuBarElements({
    windowId,
    contentData,
    onExit,
  });
  return <AppMenuBar elements={elements} />;
};
