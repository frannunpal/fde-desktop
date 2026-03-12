import type { Meta, StoryObj } from '@storybook/react';
import MenuEditApp from './MenuEditApp';

const meta: Meta<typeof MenuEditApp> = {
  title: 'Apps/MenuEditApp',
  component: MenuEditApp,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof MenuEditApp>;

export const Default: Story = {
  args: {
    window: {
      id: 'menuedit-1',
      title: 'MenuEdit',
      content: 'menuedit',
      x: 100,
      y: 100,
      width: 700,
      height: 500,
      state: 'normal',
      canMaximize: true,
      isOpen: true,
      zIndex: 1,
    },
  },
};
