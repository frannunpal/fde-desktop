import { type FC, useState, useRef, useEffect, type ReactNode, useMemo } from 'react';
import { Text, Popover, Notification, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import i18n from 'i18next';
import { useDesktopStore } from '../../stores/desktopStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useClock } from '../../hooks/useClock';
import { useWindowButtonRegistry } from '../../hooks/useWindowButtonRegistry';
import { useTaskbarContextMenu } from '../../hooks/useTaskbarContextMenu';
import { useTheme } from '../Theme/useTheme';
import Launcher from '../Launcher/Launcher';
import AppIcon from '../Shared/AppIcon';
import TaskbarContextMenu from '../TaskbarContextMenu';
import LanguageSelector from './LanguageSelector';
import type { WindowEntity } from '../../interfaces';
import classes from './Taskbar.module.css';

interface WindowButtonProps {
  win: WindowEntity;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

interface TaskbarProps {
  calendarSlot?: ReactNode;
}

const WindowButton: FC<WindowButtonProps> = ({ win, onClick, onContextMenu }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const { register, unregister } = useWindowButtonRegistry();

  useEffect(() => {
    if (ref.current) {
      register(win.id, ref.current.getBoundingClientRect());
    }
    return () => unregister(win.id);
  }, [win.id, register, unregister]);

  return (
    <button
      ref={ref}
      className={classes.windowButton}
      data-active={win.state !== 'minimized' ? 'true' : 'false'}
      onClick={onClick}
      onContextMenu={onContextMenu}
      aria-label={win.title}
    >
      <AppIcon
        fcIcon={win.fcIcon}
        iconUrl={win.iconUrl}
        fallback={win.icon}
        size={14}
        color={win.iconColor}
      />
      <Text size="xs" truncate>
        {win.title}
      </Text>
    </button>
  );
};

/** Component that handles auto-close functionality for notifications */
const NotificationItemWithAutoClose: FC<{
  notification: {
    id: string;
    title: string;
    message: string;
    onClose?: () => void;
    onClick?: () => void;
    fcIcon?: string;
    autoClose?: number;
  };
  onRemove: (id: string) => void;
}> = ({ notification, onRemove }) => {
  useEffect(() => {
    if (notification.autoClose && notification.autoClose > 0) {
      const timer = setTimeout(() => {
        onRemove(notification.id);
        notification.onClose?.();
      }, notification.autoClose);
      return () => clearTimeout(timer);
    }
  }, [notification.id, notification.autoClose, notification.onClose, onRemove, notification]);

  const handleClick = () => {
    notification.onClick?.();
  };

  return (
    <div onClick={handleClick} style={{ cursor: notification.onClick ? 'pointer' : undefined }}>
      <Notification
        withBorder
        icon={notification.fcIcon ? <AppIcon fcIcon={notification.fcIcon} size={18} /> : undefined}
        title={notification.title}
        onClose={() => {
          onRemove(notification.id);
          notification.onClose?.();
        }}
      >
        {notification.message}
      </Notification>
    </div>
  );
};

const Taskbar: FC<TaskbarProps> = ({ calendarSlot }) => {
  const { t } = useTranslation('notifications');
  const theme = useTheme();
  const taskbarBackground = theme.colors.taskbar;
  const themeMode = useSettingsStore(state => state.theme.mode);
  const toggleTheme = useSettingsStore(state => state.toggleTheme);
  const launcherIcon = useSettingsStore(state => state.launcherIcon);
  const notifications = useDesktopStore(state => state.notifications);
  const removeNotification = useDesktopStore(state => state.removeNotification);
  const windows = useDesktopStore(state => state.windows);
  const restoreWindow = useDesktopStore(state => state.restoreWindow);
  const minimizeWindow = useDesktopStore(state => state.minimizeWindow);
  const focusWindow = useDesktopStore(state => state.focusWindow);
  const closeWindow = useDesktopStore(state => state.closeWindow);
  const maximizeWindow = useDesktopStore(state => state.maximizeWindow);
  const time = useClock();
  const todayDate = useMemo(
    () =>
      new Date().toLocaleDateString(i18n.language, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    [],
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const {
    position,
    targetWindowId,
    windowMenuOpened,
    panelMenuOpened,
    launcherMenuOpened,
    openWindowMenu,
    openPanelMenu,
    openLauncherMenu,
    closeMenu,
  } = useTaskbarContextMenu();

  const targetWindowState = targetWindowId
    ? (windows.find(w => w.id === targetWindowId)?.state ?? null)
    : null;

  const prevNotifLenRef = useRef(0);
  useEffect(() => {
    if (notifications.length > prevNotifLenRef.current) {
      const timer = setTimeout(() => setNotifOpen(true), 0);
      prevNotifLenRef.current = notifications.length;
      return () => clearTimeout(timer);
    }
    prevNotifLenRef.current = notifications.length;
  }, [notifications.length]);

  const openWindows = windows.filter(w => w.isOpen);
  const { requestMinimize } = useWindowButtonRegistry();

  const handleClick = (id: string, state: string) => {
    if (state === 'minimized') {
      restoreWindow(id);
      focusWindow(id);
      return;
    }

    // Find the window with the highest zIndex among non-minimized windows
    const focusedWindow = windows
      .filter(w => w.isOpen && w.state !== 'minimized')
      .sort((a, b) => b.zIndex - a.zIndex)[0];

    if (focusedWindow && focusedWindow.id === id) {
      // Window is already focused → minimize it with animation
      requestMinimize(id);
    } else {
      // Window is visible but not focused → focus it
      focusWindow(id);
    }
  };

  return (
    <>
      <div
        className={classes.root}
        style={{ background: taskbarBackground }}
        role="toolbar"
        aria-label={i18n.t('common:taskbar.ariaLabel')}
        onContextMenu={openPanelMenu}
      >
        <Launcher fcIcon={launcherIcon} onContextMenu={openLauncherMenu} />
        {openWindows.map(win => (
          <WindowButton
            key={win.id}
            win={win}
            onClick={() => handleClick(win.id, win.state)}
            onContextMenu={e => openWindowMenu(e, win.id)}
          />
        ))}
        <div className={classes.systemTray} data-testid="system-tray">
          <Popover
            opened={notifOpen}
            onChange={setNotifOpen}
            position="top-end"
            shadow="md"
            withArrow
            keepMounted
          >
            <Popover.Target>
              <button
                className={classes.notifButton}
                onClick={() => setNotifOpen(o => !o)}
                aria-label={
                  notifOpen ? t('taskbar.hideNotifications') : t('taskbar.showNotifications')
                }
              >
                <AppIcon fcIcon={notifOpen ? 'FcCollapse' : 'FcExpand'} size={18} />
              </button>
            </Popover.Target>
            <Popover.Dropdown className={classes.notifDropdown}>
              <div className={classes.notifList}>
                {notifications.length === 0 ? (
                  <Notification title={t('empty.title')} onClose={() => setNotifOpen(false)}>
                    {t('empty.message')}
                  </Notification>
                ) : (
                  notifications.map(n => (
                    <NotificationItemWithAutoClose
                      key={n.id}
                      notification={n}
                      onRemove={removeNotification}
                    />
                  ))
                )}
              </div>
            </Popover.Dropdown>
          </Popover>
          <LanguageSelector />
          <button
            className={classes.themeToggle}
            onClick={toggleTheme}
            aria-label={
              themeMode === 'dark'
                ? t('theme.switchToLight', { ns: 'common' })
                : t('theme.switchToDark', { ns: 'common' })
            }
            title={
              themeMode === 'dark'
                ? t('theme.switchToLight', { ns: 'common' })
                : t('theme.switchToDark', { ns: 'common' })
            }
          >
            {themeMode === 'dark' ? '☀️' : '🌙'}
          </button>
          <Popover
            opened={calendarOpen}
            onChange={setCalendarOpen}
            position="top-end"
            shadow="md"
            withArrow
          >
            <Popover.Target>
              <Tooltip label={todayDate} openDelay={400}>
                <button
                  className={classes.clock}
                  onClick={() => setCalendarOpen(o => !o)}
                  aria-label={t('taskbar.clock')}
                  aria-expanded={calendarOpen}
                >
                  <Text size="xs">{time}</Text>
                </button>
              </Tooltip>
            </Popover.Target>
            <Popover.Dropdown>{calendarSlot}</Popover.Dropdown>
          </Popover>
        </div>
      </div>
      <TaskbarContextMenu
        windowMenuOpened={windowMenuOpened}
        panelMenuOpened={panelMenuOpened}
        launcherMenuOpened={launcherMenuOpened}
        menuPosition={position}
        targetWindowId={targetWindowId}
        targetWindowState={targetWindowState}
        onCloseWindow={closeWindow}
        onMinimizeWindow={minimizeWindow}
        onMaximizeWindow={maximizeWindow}
        onRestoreWindow={restoreWindow}
        onClose={closeMenu}
      />
    </>
  );
};

export default Taskbar;
