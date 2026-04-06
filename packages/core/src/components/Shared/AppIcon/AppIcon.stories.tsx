import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppIcon } from '@fde-desktop/fde-core';

const meta: Meta<typeof AppIcon> = {
  title: 'Shared/AppIcon',
  component: AppIcon,
  parameters: { layout: 'centered' },
  argTypes: {
    fcIcon: {
      control: 'select',
      options: ['FcSettings', 'FcFolder', 'FcDocument', 'FcCalendar', 'FiGithub', 'FiLinkedin'],
      description: 'Fc*, Fi*, or Vsc* icon name',
    },
    size: { control: { type: 'number', min: 8, max: 96 }, description: 'Icon size in pixels' },
    color: { control: 'color', description: 'Color (applies to Fi icons only)' },
    iconUrl: { control: 'text', description: 'Custom icon image URL' },
    fallback: { control: 'text', description: 'Emoji or text fallback when no icon matches' },
  },
};

export default meta;
type Story = StoryObj<typeof AppIcon>;

export const FcIcon: Story = {
  args: {
    fcIcon: 'FcSettings',
    size: 32,
  },
};

export const FiIcon: Story = {
  args: {
    fcIcon: 'FiGithub',
    size: 32,
    color: '#333',
  },
};

export const CustomUrl: Story = {
  args: {
    iconUrl: 'https://cdn.simpleicons.org/react',
    size: 32,
  },
};

export const EmojiFallback: Story = {
  args: {
    fallback: '🚀',
    size: 32,
  },
};

export const PdfIcon: Story = {
  args: {
    fcIcon: 'FcDocument',
    size: 32,
  },
};
