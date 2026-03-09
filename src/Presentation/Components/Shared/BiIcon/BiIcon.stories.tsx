import type { Meta, StoryObj } from '@storybook/react';
import BiIcon from './BiIcon';

const meta: Meta<typeof BiIcon> = {
  title: 'Shared/BiIcon',
  component: BiIcon,
  parameters: { layout: 'centered' },
  argTypes: {
    name: {
      control: 'select',
      options: [
        'BiStrikethrough',
        'BiFolder',
        'BiFile',
        'BiTrash',
        'BiPencil',
        'BiSearch',
        'BiHome',
      ],
      description: 'Bootstrap icon name',
    },
    size: { control: { type: 'number', min: 8, max: 96 }, description: 'Icon size in pixels' },
    color: { control: 'color', description: 'Icon color' },
  },
};

export default meta;
type Story = StoryObj<typeof BiIcon>;

export const Default: Story = {
  args: {
    name: 'BiGithub',
    size: 20,
  },
};

export const CustomSize: Story = {
  args: {
    name: 'BiFolder',
    size: 48,
  },
};

export const CustomColor: Story = {
  args: {
    name: 'BiHome',
    size: 32,
    color: '#e64980',
  },
};
