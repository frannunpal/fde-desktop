import type { Meta, StoryObj } from '@storybook/react-vite';
import { VscIcon } from '@fde-desktop/fde-core';

const meta: Meta<typeof VscIcon> = {
  title: 'Shared/VscIcon',
  component: VscIcon,
  parameters: { layout: 'centered' },
  argTypes: {
    name: {
      control: 'select',
      options: [
        'VscBold',
        'VscCode',
        'VscFile',
        'VscFolder',
        'VscGear',
        'VscTrash',
        'VscSearch',
        'VscTerminal',
      ],
      description: 'VS Code icon name',
    },
    size: { control: { type: 'number', min: 8, max: 96 }, description: 'Icon size in pixels' },
    color: { control: 'color', description: 'Icon color' },
  },
};

export default meta;
type Story = StoryObj<typeof VscIcon>;

export const Default: Story = {
  args: {
    name: 'VscCode',
    size: 20,
  },
};

export const CustomSize: Story = {
  args: {
    name: 'VscGear',
    size: 48,
  },
};

export const CustomColor: Story = {
  args: {
    name: 'VscTerminal',
    size: 32,
    color: '#228be6',
  },
};
