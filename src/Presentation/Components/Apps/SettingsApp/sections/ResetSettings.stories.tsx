import type { Meta, StoryObj } from '@storybook/react-vite';
import ResetSettings from './ResetSettings';

const meta: Meta<typeof ResetSettings> = {
  title: 'Settings/Reset',
  component: ResetSettings,
  parameters: {
    layout: 'padded',
  },
  decorators: [
    Story => (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ResetSettings>;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Reset settings shows a warning button. Clicking it opens a confirmation modal. Note: The reset action will clear all localStorage and reload the page.',
      },
    },
  },
};
