import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import Taskbar from './Taskbar';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { WindowButtonRegistryProvider } from '@presentation/Hooks/useWindowButtonRegistry';

const meta: Meta<typeof Taskbar> = {
  title: 'Common components/Taskbar',
  component: Taskbar,
  parameters: { layout: 'fullscreen' },
  decorators: [
    Story => (
      <WindowButtonRegistryProvider>
        <div style={{ height: '100vh', background: 'var(--mantine-color-body)' }}>
          <Story />
        </div>
      </WindowButtonRegistryProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Taskbar>;

export const Empty: Story = {
  decorators: [
    Story => {
      useEffect(() => {
        useDesktopStore.setState({ windows: [], icons: [], notifications: [] });
        useSettingsStore.setState({ language: 'en' });
      }, []);
      return <Story />;
    },
  ],
};

export const WithNotifications: Story = {
  decorators: [
    Story => {
      useEffect(() => {
        useDesktopStore.setState({ windows: [], icons: [], notifications: [] });
        useSettingsStore.setState({ language: 'en' });
        useDesktopStore.getState().addNotification({
          id: 'app-update',
          title: 'New version available!',
          message: 'Close this notification to install it.',
          onClose: () => window.location.reload(),
          fcIcon: 'FcEngineering',
        });
      }, []);
      return <Story />;
    },
  ],
};

export const WithWindowsAndNotifications: Story = {
  decorators: [
    Story => {
      useEffect(() => {
        useDesktopStore.setState({ windows: [], icons: [] });
        useSettingsStore.setState({ language: 'en' });
        const open = useDesktopStore.getState().openWindow;
        useDesktopStore.getState().addNotification({
          id: 'notification-en',
          title: 'Welcome!!',
          message: "Here's a notification.",
          fcIcon: 'FcApproval',
        });
        open({
          title: 'Notepad',
          content: 'notepad',
          icon: '📝',
          fcIcon: 'FcEditImage',
          x: 0,
          y: 0,
          width: 600,
          height: 400,
          minWidth: 200,
          minHeight: 150,
        });
        open({
          title: 'Terminal',
          content: 'terminal',
          icon: '💻',
          fcIcon: 'FcCommandLine',
          x: 0,
          y: 0,
          width: 600,
          height: 400,
          minWidth: 200,
          minHeight: 150,
        });
        open({
          title: 'Files',
          content: 'files',
          icon: '📁',
          fcIcon: 'FcOpenedFolder',
          x: 0,
          y: 0,
          width: 600,
          height: 400,
          minWidth: 200,
          minHeight: 150,
        });
      }, []);
      return <Story />;
    },
  ],
};

export const SpanishLanguage: Story = {
  decorators: [
    Story => {
      useEffect(() => {
        useDesktopStore.setState({ windows: [], icons: [], notifications: [] });
        useSettingsStore.setState({ language: 'es' });
        useDesktopStore.getState().addNotification({
          id: 'notification-es',
          title: '¡Bienvenido!',
          message: 'Las notificaciones están en español.',
          fcIcon: 'FcApproval',
        });
        useDesktopStore.getState().addNotification({
          id: 'notification-es-2',
          title: 'Actualización disponible',
          message: 'Haz clic para instalar la nueva versión.',
          fcIcon: 'FcDownload',
        });
      }, []);
      return <Story />;
    },
  ],
};
