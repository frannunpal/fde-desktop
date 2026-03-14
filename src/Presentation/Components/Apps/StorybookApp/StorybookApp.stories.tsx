import type { Meta, StoryObj } from '@storybook/react-vite';
import StorybookApp from './StorybookApp';
import { makeWindow, AppWithPickerOpen } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof StorybookApp> = {
  title: 'Apps/StorybookApp',
  component: StorybookApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof StorybookApp>;

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Storybook',
        content: 'storybook',
        fcIcon: 'FcReading',
        width: 1100,
        height: 700,
      })}
    />
  ),
};
