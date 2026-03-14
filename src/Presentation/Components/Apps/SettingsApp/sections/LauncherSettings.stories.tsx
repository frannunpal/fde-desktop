import type { Meta, StoryObj } from '@storybook/react-vite';
import LauncherSettings from './LauncherSettings';
import { useSettingsStore } from '@/Presentation/Store/settingsStore';

const meta: Meta<typeof LauncherSettings> = {
  title: 'Settings/Launcher',
  component: LauncherSettings,
  parameters: {
    layout: 'padded',
  },
  decorators: [
    Story => (
      <div style={{ maxWidth: 600, margin: '0 auto', height: 500 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof LauncherSettings>;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Launcher settings with default icon selected.',
      },
    },
  },
};

export const CustomIcon: Story = {
  decorators: [
    Story => {
      useSettingsStore.setState({
        launcherIcon: 'FcAndroid',
      });
      return <Story />;
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Launcher settings with a custom icon selected.',
      },
    },
  },
};
