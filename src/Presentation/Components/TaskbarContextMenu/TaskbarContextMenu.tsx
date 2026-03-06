import type { FC } from 'react';
import { Menu } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { TaskbarContextMenuProps } from '@/Shared/Interfaces/IComponentProps';
import ContextMenuAnchor from '@presentation/Components/ContextMenu/ContextMenuAnchor';
import { useFcIconElement } from '@/Presentation/Hooks/useFcIcon';
import { useOpenApp } from '@/Presentation/Hooks/useOpenApp';

import styles from './TaskbarContextMenu.module.css';

const TaskbarContextMenu: FC<TaskbarContextMenuProps> = ({
  windowMenuOpened,
  panelMenuOpened,
  menuPosition,
  targetWindowId,
  targetWindowState,
  onCloseWindow,
  onMinimizeWindow,
  onMaximizeWindow,
  onRestoreWindow,
  onWindowMenuClose,
  onPanelMenuClose,
}) => {
  const { t } = useTranslation('contextMenu');
  const ICON_PROPS = { size: 14, style: { display: 'block' } };
  const DeleteRow: FC = () => useFcIconElement('FcCancel', ICON_PROPS);
  const MinimizeRow: FC = () => useFcIconElement('FcMinus', ICON_PROPS);
  const MaximizeRow: FC = () => useFcIconElement('FcTemplate', ICON_PROPS);
  const RestoreRow: FC = () => useFcIconElement('FcUndo', ICON_PROPS);
  const SettingsRow: FC = () => useFcIconElement('FcSettings', ICON_PROPS);

  const openApp = useOpenApp();
  const isMinimized = targetWindowState === 'minimized';
  const isMaximized = targetWindowState === 'maximized';

  return (
    <>
      <Menu
        opened={windowMenuOpened}
        onClose={onWindowMenuClose}
        closeOnClickOutside
        closeOnEscape
        closeOnItemClick
        withinPortal
      >
        <ContextMenuAnchor x={menuPosition.x} y={menuPosition.y} />
        <Menu.Dropdown>
          {!isMinimized && (
            <Menu.Item
              onClick={() => {
                if (targetWindowId) onMinimizeWindow(targetWindowId);
              }}
            >
              <div className={styles.menuItem}>
                <MinimizeRow /> {t('window.minimize')}
              </div>
            </Menu.Item>
          )}
          {isMinimized || isMaximized ? (
            <Menu.Item
              onClick={() => {
                if (targetWindowId) onRestoreWindow(targetWindowId);
              }}
            >
              <div className={styles.menuItem}>
                <RestoreRow /> {t('window.restore')}
              </div>
            </Menu.Item>
          ) : (
            <Menu.Item
              onClick={() => {
                if (targetWindowId) onMaximizeWindow(targetWindowId);
              }}
            >
              <div className={styles.menuItem}>
                <MaximizeRow /> {t('window.maximize')}
              </div>
            </Menu.Item>
          )}
          <Menu.Divider />
          <Menu.Item
            onClick={() => {
              if (targetWindowId) onCloseWindow(targetWindowId);
            }}
          >
            <div className={styles.menuItem}>
              <DeleteRow /> {t('window.close')}
            </div>
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>

      <Menu
        opened={panelMenuOpened}
        onClose={onPanelMenuClose}
        closeOnClickOutside
        closeOnEscape
        closeOnItemClick
        withinPortal
      >
        <ContextMenuAnchor x={menuPosition.x} y={menuPosition.y} />
        <Menu.Dropdown>
          <Menu.Item
            onClick={() => {
              openApp('settings');
            }}
          >
            <div className={styles.menuItem}>
              <SettingsRow /> {t('apps:names.settings')}
            </div>
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
};

export default TaskbarContextMenu;
