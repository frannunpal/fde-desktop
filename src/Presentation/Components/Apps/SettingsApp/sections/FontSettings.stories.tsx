import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FontSettings from './FontSettings';
import { useSettingsStore } from '@/Presentation/Store/settingsStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const meta: Meta<typeof FontSettings> = {
  title: 'Settings/Font',
  component: FontSettings,
  parameters: {
    layout: 'padded',
  },
  decorators: [
    Story => (
      <QueryClientProvider client={queryClient}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <Story />
        </div>
      </QueryClientProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof FontSettings>;

export const Default: Story = {};

export const WithDownloadedFonts: Story = {
  decorators: [
    Story => {
      useSettingsStore.setState({
        downloadedFonts: ['Source Code Pro', 'Open Sans'],
      });
      return <Story />;
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Font settings with some fonts already downloaded and ready to use.',
      },
    },
  },
};

export const CustomFontSelected: Story = {
  decorators: [
    Story => {
      useSettingsStore.setState({
        font: 'Roboto',
        downloadedFonts: ['Roboto'],
        fontSize: 16,
      });
      return <Story />;
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Font settings with a custom downloaded font selected and larger font size.',
      },
    },
  },
};

export const LargeFontSize: Story = {
  decorators: [
    Story => {
      useSettingsStore.setState({
        fontSize: 20,
      });
      return <Story />;
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Font settings with larger font size (20px).',
      },
    },
  },
};

export const SmallFontSize: Story = {
  decorators: [
    Story => {
      useSettingsStore.setState({
        fontSize: 10,
      });
      return <Story />;
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Font settings with smaller font size (10px).',
      },
    },
  },
};
