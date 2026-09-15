import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { ActionIcon, Badge, Group, Notification, Popover, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '../../stores/desktopStore';
import { useFcIconElement } from '../../hooks/useDynamicIcon';
import AppIcon from '../Shared/AppIcon';
import type { TrayNotification } from '../../interfaces';
import classes from './NotificationCenter.module.css';

/** Bell glyph taken from the `fc` set — react-icons has no `FcBell`. */
const TRIGGER_ICON = 'FcAlarmClock';

interface NotificationCardProps {
  notification: TrayNotification;
  read: boolean;
  onActivate: (id: string) => void;
  onDismiss: (id: string) => void;
}

const NotificationCard: FC<NotificationCardProps> = ({
  notification,
  read,
  onActivate,
  onDismiss,
}) => {
  const { t, i18n } = useTranslation('notifications');
  const { id, autoClose, receivedAt } = notification;

  useEffect(() => {
    if (!autoClose || autoClose <= 0) return;
    const timer = setTimeout(() => onDismiss(id), autoClose);
    return () => clearTimeout(timer);
  }, [id, autoClose, onDismiss]);

  return (
    <div
      className={classes.card}
      data-testid={`notification-${id}`}
      data-unread={read ? 'false' : 'true'}
      onClick={() => onActivate(id)}
    >
      <Notification
        withBorder
        icon={notification.fcIcon ? <AppIcon fcIcon={notification.fcIcon} size={18} /> : undefined}
        title={
          <span className={classes.title}>
            <span
              className={read ? classes.titleText : `${classes.titleText} ${classes.titleUnread}`}
            >
              {notification.title}
            </span>
            {!read && <span className={classes.unreadDot} />}
          </span>
        }
        onClose={() => onDismiss(id)}
        closeButtonProps={{
          'aria-label': t('notifCenter.dismiss'),
          onClick: event => event.stopPropagation(),
        }}
      >
        <Text size="sm">{notification.message}</Text>
        <time className={classes.time} dateTime={new Date(receivedAt).toISOString()}>
          {new Date(receivedAt).toLocaleTimeString(i18n.language, {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
      </Notification>
    </div>
  );
};

/**
 * System tray notification center: the taskbar bell with its unread badge and the panel
 * that lists, reads, activates and clears the notifications held by the desktop store.
 */
const NotificationCenter: FC = () => {
  const { t } = useTranslation('notifications');
  const notifications = useDesktopStore(state => state.notifications);
  const removeNotification = useDesktopStore(state => state.removeNotification);

  const [opened, setOpened] = useState(false);
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(() => new Set<string>());

  const triggerIcon = useFcIconElement(TRIGGER_ICON, { size: 18 });
  const markAllReadIcon = useFcIconElement('FcCheckmark', { size: 14 });
  const clearAllIcon = useFcIconElement('FcFullTrash', { size: 14 });

  const unreadCount = notifications.filter(item => !readIds.has(item.id)).length;

  // Kept from the previous tray: a notification arriving brings the panel up.
  const previousCountRef = useRef(0);
  useEffect(() => {
    if (notifications.length > previousCountRef.current) {
      setOpened(true);
    }
    previousCountRef.current = notifications.length;
  }, [notifications.length]);

  const dismiss = useCallback(
    (id: string) => {
      const notification = useDesktopStore.getState().notifications.find(item => item.id === id);
      if (!notification) return;
      removeNotification(id);
      notification.onClose?.();
      setReadIds(previous => {
        if (!previous.has(id)) return previous;
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
    },
    [removeNotification],
  );

  const activate = useCallback((id: string) => {
    setReadIds(previous => (previous.has(id) ? previous : new Set(previous).add(id)));
    const notification = useDesktopStore.getState().notifications.find(item => item.id === id);
    if (!notification?.onClick) return;
    notification.onClick();
    setOpened(false);
  }, []);

  const markAllAsRead = useCallback(() => {
    setReadIds(new Set(useDesktopStore.getState().notifications.map(item => item.id)));
  }, []);

  const clearAll = useCallback(() => {
    useDesktopStore.getState().notifications.forEach(item => removeNotification(item.id));
    setReadIds(new Set<string>());
  }, [removeNotification]);

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="top-end"
      shadow="md"
      withArrow
      keepMounted
    >
      <Popover.Target>
        <button
          type="button"
          className={classes.trigger}
          data-testid="notification-trigger"
          onClick={() => setOpened(current => !current)}
          aria-label={opened ? t('taskbar.hideNotifications') : t('taskbar.showNotifications')}
          aria-expanded={opened}
        >
          {triggerIcon}
          {unreadCount > 0 && (
            <Badge
              component="span"
              role="status"
              className={classes.badge}
              size="xs"
              aria-label={t('taskbar.unreadCount', { count: unreadCount })}
            >
              {unreadCount}
            </Badge>
          )}
        </button>
      </Popover.Target>
      <Popover.Dropdown className={classes.dropdown}>
        <div className={classes.header}>
          <Text size="sm" fw={600}>
            {t('notifCenter.title')}
          </Text>
          <Group gap={2} className={classes.headerActions}>
            <Tooltip label={t('notifCenter.markAllRead')} openDelay={400}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                aria-label={t('notifCenter.markAllRead')}
                disabled={unreadCount === 0}
                onClick={markAllAsRead}
              >
                {markAllReadIcon}
              </ActionIcon>
            </Tooltip>
            <Tooltip label={t('notifCenter.clearAll')} openDelay={400}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                aria-label={t('notifCenter.clearAll')}
                disabled={notifications.length === 0}
                onClick={clearAll}
              >
                {clearAllIcon}
              </ActionIcon>
            </Tooltip>
          </Group>
        </div>
        <div className={classes.list}>
          {notifications.length === 0 ? (
            <Notification title={t('empty.title')} onClose={() => setOpened(false)}>
              {t('empty.message')}
            </Notification>
          ) : (
            notifications.map(notification => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                read={readIds.has(notification.id)}
                onActivate={activate}
                onDismiss={dismiss}
              />
            ))
          )}
        </div>
      </Popover.Dropdown>
    </Popover>
  );
};

export default NotificationCenter;
