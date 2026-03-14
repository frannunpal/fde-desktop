import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SettingsApp from './SettingsApp';
import { makeWindow, AppWithPickerOpen } from '@/Shared/Testing/Storybook';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const meta: Meta<typeof SettingsApp> = {
  title: 'Apps/SettingsApp',
  component: SettingsApp,
  parameters: { layout: 'fullscreen' },
  decorators: [
    Story => (
      <QueryClientProvider client={queryClient}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SettingsApp>;

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Settings',
        content: 'settings',
        fcIcon: 'FcSettings',
        width: 800,
        height: 580,
      })}
    />
  ),
};
