import { useSettingsStore } from '@presentation/Store/settingsStore';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import LanguageSettings from './LanguageSettings';

const meta: Meta<typeof LanguageSettings> = {
  title: 'Settings/LanguageSettings',
  component: LanguageSettings,
  parameters: { layout: 'padded' },
};

export default meta;
type Story = StoryObj<typeof LanguageSettings>;

export const Default: Story = {
  decorators: [
    Story => {
      useEffect(() => {
        useSettingsStore.setState({ language: 'en' });
      }, []);
      return <Story />;
    },
  ],
};

export const Spanish: Story = {
  decorators: [
    Story => {
      useEffect(() => {
        useSettingsStore.setState({ language: 'es' });
      }, []);
      return <Story />;
    },
  ],
};
