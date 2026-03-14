import type { Meta, StoryObj } from '@storybook/react-vite';
import MenuEditApp from './MenuEditApp';
import { makeWindow, AppWithPickerOpen } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof MenuEditApp> = {
  title: 'Apps/MenuEditApp',
  component: MenuEditApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof MenuEditApp>;

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Edit Menu',
        content: 'menuedit',
        fcIcon: 'FcSettings',
        width: 700,
        height: 500,
      })}
    />
  ),
};
