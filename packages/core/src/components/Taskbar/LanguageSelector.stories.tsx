import type { Meta, StoryObj } from '@storybook/react-vite';
import { LanguageSelector } from '@fde-desktop/fde-core';

const meta: Meta<typeof LanguageSelector> = {
  title: 'Common components/LanguageSelector',
  component: LanguageSelector,
  parameters: { layout: 'centered' },
  decorators: [
    Story => (
      <div style={{ background: '#1a1b1e', padding: 16, borderRadius: 8 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof LanguageSelector>;

export const Default: Story = {};
