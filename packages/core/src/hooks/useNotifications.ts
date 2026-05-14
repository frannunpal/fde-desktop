import { useCallback } from 'react';
import { useDesktopStore } from '../stores/desktopStore';
import type { NotificationItem } from '../interfaces';
import { generateUUID } from '../utils/uuid';
import { useSound } from './useSound';
import { useSettingsStore } from '../stores/settingsStore';

export const useNotifications = () => {
  const notifications = useDesktopStore(state => state.notifications);
  const addNotification = useDesktopStore(state => state.addNotification);
  const removeNotification = useDesktopStore(state => state.removeNotification);
  const { play: playSound } = useSound();
  const soundSettings = useSettingsStore(state => state.sound);

  const notify = useCallback(
    (
      title: string,
      message: string,
      options?: { fcIcon?: string; onClose?: () => void; onClick?: () => void; autoClose?: number },
    ) => {
      const item: NotificationItem = {
        id: generateUUID(),
        title,
        message,
        fcIcon: options?.fcIcon,
        onClose: options?.onClose,
        onClick: options?.onClick,
        autoClose: options?.autoClose,
      };
      addNotification(item);

      // Play sound if enabled
      if (soundSettings.enabled) {
        const soundUrl =
          soundSettings.notificationSound === 'custom'
            ? soundSettings.customSoundUrl
            : soundSettings.notificationSound;
        if (soundUrl) {
          playSound(soundUrl, soundSettings.volume);
        }
      }

      return item.id;
    },
    [addNotification, soundSettings, playSound],
  );

  const dismiss = useCallback(
    (id: string) => {
      removeNotification(id);
    },
    [removeNotification],
  );

  return {
    notifications,
    notify,
    dismiss,
  };
};
