// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { setupDesktopTest } from '../../test/Utils/setupDesktopTest';
import { resetDesktopStore } from '../../test/Utils/resetDesktopStore';
import { renderWithMantine as wrapper } from '../../test/Utils/renderWithMantine';
import { useDesktopStore } from '../../stores/desktopStore';
import type { NotificationItem } from '../../interfaces';
import NotificationCenter from './NotificationCenter';

const makeNotification = (overrides: Partial<NotificationItem> = {}): NotificationItem => ({
  id: 'n1',
  title: 'Test notification',
  message: 'Test message',
  ...overrides,
});

const seed = (...notifications: NotificationItem[]) =>
  notifications.forEach(item => useDesktopStore.getState().addNotification(item));

describe('NotificationCenter', () => {
  let localStorageMock: Storage;

  beforeEach(() => {
    localStorageMock = setupDesktopTest();
    resetDesktopStore(useDesktopStore, localStorageMock);
  });

  it('should render the tray trigger without a badge when nothing is unread', () => {
    // Act
    render(<NotificationCenter />, { wrapper });

    // Assert
    expect(screen.getByLabelText('notifications:taskbar.showNotifications')).toBeInTheDocument();
    expect(screen.queryByLabelText('notifications:taskbar.unreadCount')).not.toBeInTheDocument();
  });

  it('should open the empty state from the tray trigger', () => {
    // Arrange
    render(<NotificationCenter />, { wrapper });

    // Act
    fireEvent.click(screen.getByLabelText('notifications:taskbar.showNotifications'));

    // Assert
    expect(screen.getByLabelText('notifications:taskbar.hideNotifications')).toBeInTheDocument();
    expect(screen.getByText('notifications:empty.title')).toBeInTheDocument();
    expect(screen.getByText('notifications:empty.message')).toBeInTheDocument();
  });

  it('should list the pending notifications with their timestamp and unread badge', async () => {
    // Arrange
    seed(
      makeNotification({ id: 'n1', title: 'File saved', message: 'report.pdf' }),
      makeNotification({ id: 'n2', title: 'Update ready', message: 'Restart to install' }),
    );

    // Act
    render(<NotificationCenter />, { wrapper });

    // Assert — the panel comes up as soon as a notification is pending
    await waitFor(() => {
      expect(screen.getByText('File saved')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('notifications:taskbar.hideNotifications')).toBeInTheDocument();
    expect(screen.getByText('report.pdf')).toBeInTheDocument();
    expect(screen.getByText('Update ready')).toBeInTheDocument();
    expect(screen.getByLabelText('notifications:taskbar.unreadCount')).toHaveTextContent('2');

    const timestamp = screen.getByTestId('notification-n1').querySelector('time');
    expect(timestamp?.textContent).toMatch(/\d{1,2}:\d{2}/);
  });

  it('should run onClose and drop the notification when it is dismissed', async () => {
    // Arrange
    const onClose = vi.fn();
    seed(makeNotification({ id: 'n1', onClose }));
    render(<NotificationCenter />, { wrapper });
    await waitFor(() => {
      expect(screen.getByLabelText('notifications:notifCenter.dismiss')).toBeInTheDocument();
    });

    // Act
    fireEvent.click(screen.getByLabelText('notifications:notifCenter.dismiss'));

    // Assert
    expect(onClose).toHaveBeenCalledOnce();
    expect(useDesktopStore.getState().notifications).toHaveLength(0);
    expect(screen.getByText('notifications:empty.title')).toBeInTheDocument();
  });

  it('should run onClick and mark the notification as read when it is activated', async () => {
    // Arrange
    const onClick = vi.fn();
    seed(makeNotification({ id: 'n1', title: 'Update ready', onClick }));
    render(<NotificationCenter />, { wrapper });
    await waitFor(() => {
      expect(screen.getByText('Update ready')).toBeInTheDocument();
    });

    // Act
    fireEvent.click(screen.getByText('Update ready'));

    // Assert
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText('notifications:taskbar.unreadCount')).not.toBeInTheDocument();
    expect(useDesktopStore.getState().notifications).toHaveLength(1);
  });

  it('should mark every notification as read', async () => {
    // Arrange
    seed(makeNotification({ id: 'n1' }), makeNotification({ id: 'n2' }));
    render(<NotificationCenter />, { wrapper });
    await waitFor(() => {
      expect(screen.getByLabelText('notifications:notifCenter.markAllRead')).toBeEnabled();
    });

    // Act
    fireEvent.click(screen.getByLabelText('notifications:notifCenter.markAllRead'));

    // Assert
    expect(screen.queryByLabelText('notifications:taskbar.unreadCount')).not.toBeInTheDocument();
    expect(useDesktopStore.getState().notifications).toHaveLength(2);
  });

  it('should clear every notification', async () => {
    // Arrange
    seed(makeNotification({ id: 'n1' }), makeNotification({ id: 'n2' }));
    render(<NotificationCenter />, { wrapper });
    await waitFor(() => {
      expect(screen.getByLabelText('notifications:notifCenter.clearAll')).toBeEnabled();
    });

    // Act
    fireEvent.click(screen.getByLabelText('notifications:notifCenter.clearAll'));

    // Assert
    expect(useDesktopStore.getState().notifications).toHaveLength(0);
    expect(screen.getByText('notifications:empty.title')).toBeInTheDocument();
  });

  it('should auto-close a notification once its autoClose elapses', async () => {
    // Arrange
    const onClose = vi.fn();
    seed(makeNotification({ id: 'n1', autoClose: 20, onClose }));

    // Act
    render(<NotificationCenter />, { wrapper });

    // Assert
    await waitFor(() => {
      expect(useDesktopStore.getState().notifications).toHaveLength(0);
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should disable the bulk actions when there is nothing to act on', () => {
    // Act
    render(<NotificationCenter />, { wrapper });

    // Assert
    expect(screen.getByLabelText('notifications:notifCenter.markAllRead')).toBeDisabled();
    expect(screen.getByLabelText('notifications:notifCenter.clearAll')).toBeDisabled();
  });
});
