import type { Meta, StoryObj } from '@storybook/react-vite';
import AppEmptyState from './AppEmptyState';

const meta: Meta<typeof AppEmptyState> = {
  title: 'Shared/AppEmptyState',
  component: AppEmptyState,
  parameters: { layout: 'centered' },
  argTypes: {
    label: { control: 'text', description: 'Text label displayed below the animation' },
  },
};

export default meta;
type Story = StoryObj<typeof AppEmptyState>;

export const Default: Story = {
  args: {},
};

export const CustomLabel: Story = {
  args: {
    label: 'Coming Soon',
  },
};
