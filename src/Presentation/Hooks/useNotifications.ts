import { useCallback } from 'react';
import { useDesktopStore } from '@/Presentation/Store/desktopStore';
import type { NotificationItem } from '@/Shared/Interfaces/IDesktopState';
import { generateUUID } from '@/Shared/Utils/uuid';

export const useNotifications = () => {
  const notifications = useDesktopStore(state => state.notifications);
  const addNotification = useDesktopStore(state => state.addNotification);
  const removeNotification = useDesktopStore(state => state.removeNotification);

  const notify = useCallback(
    (title: string, message: string, options?: { fcIcon?: string; onClose?: () => void }) => {
      const item: NotificationItem = {
        id: generateUUID(),
        title,
        message,
        fcIcon: options?.fcIcon,
        onClose: options?.onClose,
      };
      addNotification(item);
      return item.id;
    },
    [addNotification],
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
    addNotification,
    removeNotification,
  };
};
