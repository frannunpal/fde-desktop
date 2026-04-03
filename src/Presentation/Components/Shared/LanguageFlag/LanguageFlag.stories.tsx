import type { Meta, StoryObj } from '@storybook/react-vite';
import { LanguageFlag } from '@fde-desktop/fde-core';

const meta: Meta<typeof LanguageFlag> = {
  title: 'Common components/LanguageFlag',
  component: LanguageFlag,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    lang: {
      control: 'select',
      options: ['en', 'es'],
      description: 'Language code for the flag',
    },
    size: {
      control: { type: 'range', min: 12, max: 48, step: 4 },
      description: 'Flag height in pixels',
    },
  },
};

export default meta;
type Story = StoryObj<typeof LanguageFlag>;

export const English: Story = {
  args: {
    lang: 'en',
    size: 24,
  },
};

export const Spanish: Story = {
  args: {
    lang: 'es',
    size: 24,
  },
};

export const Small: Story = {
  args: {
    lang: 'en',
    size: 16,
  },
};

export const Medium: Story = {
  args: {
    lang: 'es',
    size: 24,
  },
};

export const Large: Story = {
  args: {
    lang: 'en',
    size: 40,
  },
};

export const SideBySide: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <LanguageFlag lang="en" size={24} />
      <LanguageFlag lang="es" size={24} />
    </div>
  ),
};
