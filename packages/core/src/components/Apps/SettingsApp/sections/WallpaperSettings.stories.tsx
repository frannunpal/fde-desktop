import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSettingsStore } from '@fde-desktop/fde-core';
import WallpaperSettings from './WallpaperSettings';

const meta: Meta<typeof WallpaperSettings> = {
  title: 'Settings/WallpaperSettings',
  component: WallpaperSettings,
  parameters: {
    layout: 'padded',
  },
  decorators: [
    Story => (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof WallpaperSettings>;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Default wallpaper settings with Static Image module selected. Shows preview of current wallpaper and options to upload, choose from file system, or enter a URL.',
      },
    },
  },
};

export const WithCustomWallpaper: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Wallpaper settings with a custom wallpaper URL set.',
      },
    },
  },
  decorators: [
    Story => {
      useSettingsStore.setState({
        wallpaper: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920',
      });
      return <Story />;
    },
  ],
};

export const GradientModule: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Gradient wallpaper module. Allows creating CSS gradients with up to 5 colors, angle control, and preset selections.',
      },
    },
  },
  decorators: [
    Story => {
      useSettingsStore.setState({
        wallpaperModule: 'gradient',
        wallpaper: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      });
      return <Story />;
    },
  ],
};
