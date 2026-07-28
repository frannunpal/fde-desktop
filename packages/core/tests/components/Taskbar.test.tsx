// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { setupDesktopTest } from '../../src/test/Utils/setupDesktopTest';
import { resetDesktopStore } from '../../src/test/Utils/resetDesktopStore';
import { renderWithMantine as wrapper } from '../../src/test/Utils/renderWithMantine';
import { makeWindowInput } from '../../src/test/Utils/makeWindowInput';
import type { NotificationItem } from '../../src/interfaces/IDesktopState';

// ── Hoisted spies ──
const { requestMinimizeSpy } = vi.hoisted(() => ({
  requestMinimizeSpy: vi.fn(),
}));

vi.mock('../../src/hooks/useClock', () => ({ useClock: () => '10:30' }));
vi.mock('../../src/components/Launcher/Launcher', () => ({
  default: () => <button aria-label="Launcher">⊞</button>,
}));
vi.mock('../../src/hooks/useWindowButtonRegistry', () => ({
  useWindowButtonRegistry: () => ({
    register: vi.fn(),
    unregister: vi.fn(),
    getRect: () => undefined,
    requestMinimize: requestMinimizeSpy,
  }),
}));

const localStorageMock = setupDesktopTest();

const { useDesktopStore } = await import('../../src/stores/desktopStore');
const { useSettingsStore } = await import('../../src/stores/settingsStore');
const { default: Taskbar } = await import('../../src/components/Taskbar/Taskbar');

const baseInput = makeWindowInput({ title: 'Notepad', width: 600, height: 400 });

const makeNotification = (overrides: Partial<NotificationItem> = {}): NotificationItem => ({
  id: 'test-notif',
  title: 'Test notification',
  message: 'Test message',
  ...overrides,
});

describe('Taskbar component', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
    useSettingsStore.getState().setThemeMode('light');
    useSettingsStore.setState({ themeSetManually: false });
  });

  it('should render the clock', () => {
    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('notifications:taskbar.clock')).toHaveTextContent('10:30');
  });

  it('should render a button for each open window', () => {
    // Arrange
    useDesktopStore.getState().openWindow(baseInput);
    useDesktopStore.getState().openWindow({ ...baseInput, title: 'Terminal' });

    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('Notepad')).toBeInTheDocument();
    expect(screen.getByLabelText('Terminal')).toBeInTheDocument();
  });

  it('should restore a minimized window when its button is clicked', () => {
    // Arrange
    useDesktopStore.getState().openWindow(baseInput);
    const win = useDesktopStore.getState().windows[0];
    useDesktopStore.getState().minimizeWindow(win.id);
    render(<Taskbar />, { wrapper });

    // Act
    fireEvent.click(screen.getByLabelText('Notepad'));

    // Assert
    expect(useDesktopStore.getState().windows[0].state).toBe('normal');
  });

  it('should minimize a normal window when its button is clicked', () => {
    // Arrange
    useDesktopStore.getState().openWindow(baseInput);
    const win = useDesktopStore.getState().windows[0];
    render(<Taskbar />, { wrapper });

    // Act
    fireEvent.click(screen.getByLabelText('Notepad'));

    // Assert — should call requestMinimize with the window id
    expect(requestMinimizeSpy).toHaveBeenCalledWith(win.id);
  });

  it('should mark the active window button with data-active=true', () => {
    // Arrange
    useDesktopStore.getState().openWindow(baseInput);

    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('Notepad')).toHaveAttribute('data-active', 'true');
  });

  it('should mark a minimized window button with data-active=false', () => {
    // Arrange
    useDesktopStore.getState().openWindow(baseInput);
    const win = useDesktopStore.getState().windows[0];
    useDesktopStore.getState().minimizeWindow(win.id);

    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('Notepad')).toHaveAttribute('data-active', 'false');
  });

  it('should render the theme toggle button with moon icon in light mode', () => {
    // Arrange
    useSettingsStore.getState().setThemeMode('light');

    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('common:theme.switchToDark')).toBeInTheDocument();
    expect(screen.getByLabelText('common:theme.switchToDark')).toHaveTextContent('🌙');
  });

  it('should render the theme toggle button with sun icon in dark mode', () => {
    // Arrange
    useSettingsStore.getState().setThemeMode('dark');

    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('common:theme.switchToLight')).toBeInTheDocument();
    expect(screen.getByLabelText('common:theme.switchToLight')).toHaveTextContent('☀️');
  });

  it('should toggle theme when the theme button is clicked', () => {
    // Arrange
    useSettingsStore.getState().setThemeMode('light');
    render(<Taskbar />, { wrapper });

    // Act
    fireEvent.click(screen.getByLabelText('common:theme.switchToDark'));

    // Assert
    expect(useSettingsStore.getState().theme.mode).toBe('dark');
  });

  it('should always render the notification button', () => {
    // Act
    render(<Taskbar />, { wrapper });

    // Assert
    expect(screen.getByLabelText('notifications:taskbar.showNotifications')).toBeInTheDocument();
  });

  it('should show the empty state when opened with no notifications', () => {
    // Arrange
    useDesktopStore.setState({ notifications: [] });
    render(<Taskbar />, { wrapper });

    // Act
    fireEvent.click(screen.getByLabelText('notifications:taskbar.showNotifications'));

    // Assert
    expect(document.body.querySelector('.mantine-Notification-root')).toBeInTheDocument();
  });

  it('should auto-open the panel and show Hide label when notifications are present on mount', async () => {
    // Arrange
    useDesktopStore.setState({ notifications: [makeNotification({ title: 'Test notification' })] });

    // Act
    render(<Taskbar />, { wrapper });

    // Assert — wait for the effect to fire (setTimeout 0 in Taskbar component)
    await waitFor(() => {
      expect(screen.getByLabelText('notifications:taskbar.hideNotifications')).toBeInTheDocument();
    });
  });

  it('should call the notification onClose and remove it when closed', () => {
    // Arrange
    const onCloseMock = vi.fn();
    useDesktopStore.setState({
      notifications: [makeNotification({ id: 'n1', title: 'Alert', onClose: onCloseMock })],
    });
    render(<Taskbar />, { wrapper });
    // Panel auto-opens because notifications.length > 0

    // Act — close the notification (keepMounted renders it in document.body portal)
    const closeBtn = document.body.querySelector(
      '.mantine-Notification-closeButton',
    ) as HTMLElement;
    fireEvent.click(closeBtn);

    // Assert
    expect(onCloseMock).toHaveBeenCalledOnce();
    expect(useDesktopStore.getState().notifications).toHaveLength(0);
  });
});
