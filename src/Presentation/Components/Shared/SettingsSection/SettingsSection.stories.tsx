import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Switch } from '@mantine/core';
import SettingsSection from './SettingsSection';

const meta: Meta<typeof SettingsSection> = {
  title: 'Shared/SettingsSection',
  component: SettingsSection,
  parameters: { layout: 'centered' },
  argTypes: {
    title: { control: 'text', description: 'Section title' },
    description: { control: 'text', description: 'Optional description below the title' },
  },
};

export default meta;
type Story = StoryObj<typeof SettingsSection>;

export const Default: Story = {
  args: {
    title: 'Appearance',
    children: <Switch label="Dark mode" />,
  },
};

export const WithDescription: Story = {
  args: {
    title: 'Reset',
    description: 'Reset all settings to their default values. This action cannot be undone.',
    children: (
      <Button color="red" size="sm">
        Reset All
      </Button>
    ),
  },
};
