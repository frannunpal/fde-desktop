import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu } from '@mantine/core';
import type { DesktopContextMenuProps } from '../../interfaces/IComponentProps';
import { APPS } from '../../constants/apps';
import ContextMenuAnchor from './ContextMenuAnchor';

const CONTEXT_MENU_APPS = APPS.filter(a => a.id !== 'settings');

const ContextMenu: FC<DesktopContextMenuProps> = ({
  opened,
  position,
  onClose,
  onOpenApp,
  onToggleTheme,
}) => {
  const { t } = useTranslation('contextMenu');
  return (
    <Menu
      opened={opened}
      onClose={onClose}
      closeOnClickOutside
      closeOnEscape
      closeOnItemClick
      withinPortal
    >
      <ContextMenuAnchor x={position.x} y={position.y} />
      <Menu.Dropdown>
        {CONTEXT_MENU_APPS.map(app => (
          <Menu.Item key={app.id} onClick={() => onOpenApp(app.id)}>
            Open {app.name}
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item onClick={() => onOpenApp('settings', { initialSection: 'wallpaper' })}>
          Settings → Wallpaper
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item onClick={onToggleTheme}>{t('contextMenu:app.toggleTheme')}</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
};

export default ContextMenu;
