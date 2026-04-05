import type { Meta, StoryObj } from '@storybook/react-vite';
import { DirtyIndicator } from '@fde-desktop/fde-core';

const meta: Meta<typeof DirtyIndicator> = {
  title: 'Shared/DirtyIndicator',
  component: DirtyIndicator,
  parameters: { layout: 'centered' },
  argTypes: {
    size: { control: { type: 'number', min: 8, max: 64 }, description: 'Icon size in pixels' },
  },
};

export default meta;
type Story = StoryObj<typeof DirtyIndicator>;

export const Default: Story = {
  args: {},
};

export const Large: Story = {
  args: {
    size: 32,
  },
};
