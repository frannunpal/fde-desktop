import { type FC, useState, useLayoutEffect, useMemo, type CSSProperties } from 'react';
import { Menu } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { TaskbarContextMenuProps } from '@/Shared/Interfaces/IComponentProps';
import ContextMenuAnchor from '@presentation/Components/ContextMenu/ContextMenuAnchor';
import { useFcIconElement } from '@/Presentation/Hooks/useFcIcon';
import { useOpenApp } from '@/Presentation/Hooks/useOpenApp';
import { useAppName } from '@/Presentation/Hooks/useAppName';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useTaskbarHeight } from '@presentation/Hooks/useTaskbarHeight';
import { TASKBAR_HEIGHT } from '@shared/Constants/layout';

import styles from './TaskbarContextMenu.module.css';

const MENU_MARGIN = 8;

const TaskbarContextMenu: FC<TaskbarContextMenuProps> = ({
  windowMenuOpened,
  panelMenuOpened,
  launcherMenuOpened,
  menuPosition,
  targetWindowId,
  targetWindowState,
  onCloseWindow,
  onMinimizeWindow,
  onMaximizeWindow,
  onRestoreWindow,
  onWindowMenuClose,
  onPanelMenuClose,
  onLauncherMenuClose,
}) => {
  const { t } = useTranslation('contextMenu');
  const ICON_PROPS = { size: 14, style: { display: 'block' } };
  const DeleteRow: FC = () => useFcIconElement('FcCancel', ICON_PROPS);
  const MinimizeRow: FC = () => useFcIconElement('FcMinus', ICON_PROPS);
  const MaximizeRow: FC = () => useFcIconElement('FcTemplate', ICON_PROPS);
  const RestoreRow: FC = () => useFcIconElement('FcUndo', ICON_PROPS);
  const SettingsRow: FC = () => useFcIconElement('FcSettings', ICON_PROPS);
  const FolderRow: FC = () => useFcIconElement('FcFolder', ICON_PROPS);

  const openApp = useOpenApp();
  const appName = useAppName('menuedit');
  const openWindow = useDesktopStore(state => state.openWindow);
  const isMinimized = targetWindowState === 'minimized';
  const isMaximized = targetWindowState === 'maximized';

  const { menuRef: windowMenuRef, menuHeight: windowMenuHeight } =
    useTaskbarHeight(windowMenuOpened);
  const { menuRef: panelMenuRef, menuHeight: panelMenuHeight } = useTaskbarHeight(panelMenuOpened);
  const { menuRef: launcherMenuRef, menuHeight: launcherMenuHeight } =
    useTaskbarHeight(launcherMenuOpened);

  const [windowReady, setWindowReady] = useState(false);
  const [panelReady, setPanelReady] = useState(false);
  const [launcherReady, setLauncherReady] = useState(false);

  useLayoutEffect(() => {
    if (!windowMenuOpened) setWindowReady(false);
    if (windowMenuOpened && windowMenuHeight > 0) setWindowReady(true);
  }, [windowMenuOpened, windowMenuHeight]);

  useLayoutEffect(() => {
    if (!panelMenuOpened) setPanelReady(false);
    if (panelMenuOpened && panelMenuHeight > 0) setPanelReady(true);
  }, [panelMenuOpened, panelMenuHeight]);

  useLayoutEffect(() => {
    if (!launcherMenuOpened) setLauncherReady(false);
    if (launcherMenuOpened && launcherMenuHeight > 0) setLauncherReady(true);
  }, [launcherMenuOpened, launcherMenuHeight]);

  const activeMenuInfo = useMemo(() => {
    if (windowMenuOpened) return { height: windowMenuHeight, ready: windowReady };
    if (panelMenuOpened) return { height: panelMenuHeight, ready: panelReady };
    if (launcherMenuOpened) return { height: launcherMenuHeight, ready: launcherReady };
    return { height: 0, ready: false };
  }, [
    windowMenuOpened,
    panelMenuOpened,
    launcherMenuOpened,
    windowMenuHeight,
    panelMenuHeight,
    launcherMenuHeight,
    windowReady,
    panelReady,
    launcherReady,
  ]);

  const adjustedPosition = useMemo(() => {
    const { x, y } = menuPosition;
    const { height, ready } = activeMenuInfo;

    let adjustedY = y - MENU_MARGIN;

    if (ready && height > 0) {
      const nearBottom = y > window.innerHeight - TASKBAR_HEIGHT - height - MENU_MARGIN;
      if (nearBottom) {
        adjustedY = y - height + MENU_MARGIN;
      }
    }

    return { x, y: adjustedY };
  }, [menuPosition, activeMenuInfo]);

  const handleEditLauncher = () => {
    onLauncherMenuClose();
    openWindow({
      title: appName,
      content: 'menuedit',
      fcIcon: 'FcFolder',
      x: Math.min(menuPosition.x + 10, window.innerWidth - 800),
      y: Math.min(menuPosition.y + 10, window.innerHeight - 600),
      width: 700,
      height: 500,
      minWidth: 500,
      minHeight: 400,
    });
  };

  const handleOpenSettings = () => {
    onLauncherMenuClose();
    openApp('settings');
  };

  const getMenuStyle = (isReady: boolean): CSSProperties => ({
    opacity: isReady ? 1 : 0,
    transition: 'opacity 0.05s ease',
    zIndex: 99999,
  });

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
        <ContextMenuAnchor x={adjustedPosition.x} y={adjustedPosition.y} />
        <Menu.Dropdown ref={windowMenuRef} style={getMenuStyle(windowReady)}>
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
        <ContextMenuAnchor x={adjustedPosition.x} y={adjustedPosition.y} />
        <Menu.Dropdown ref={panelMenuRef} style={getMenuStyle(panelReady)}>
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

      <Menu
        opened={launcherMenuOpened}
        onClose={onLauncherMenuClose}
        closeOnClickOutside
        closeOnEscape
        closeOnItemClick
        withinPortal
      >
        <ContextMenuAnchor x={adjustedPosition.x} y={adjustedPosition.y} />
        <Menu.Dropdown ref={launcherMenuRef} style={getMenuStyle(launcherReady)}>
          <Menu.Label>{t('launcher.title')}</Menu.Label>
          <Menu.Item leftSection={<FolderRow />} onClick={handleEditLauncher}>
            {t('launcher.editLauncher')}
          </Menu.Item>
          <Menu.Item leftSection={<SettingsRow />} onClick={handleOpenSettings}>
            {t('apps:names.settings')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
};

export default TaskbarContextMenu;
