import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Text } from '@mantine/core';
import classes from './PortraitWarning.module.css';

const PortraitWarningForStory = ({ onDismiss }: { onDismiss: () => void }) => {
  return (
    <div className={classes.overlay}>
      <div className={classes.content}>
        <div className={classes.phoneIcon}>
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <rect x="5" y="2" width="14" height="20" rx="2" />
            <line x1="12" y1="18" x2="12" y2="18.01" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <Text size="lg" fw={500} className={classes.title}>
          Turn your device
        </Text>
        <Text size="sm" c="dimmed" className={classes.message}>
          For a better experience use this app desktop OR horizontal mode
        </Text>
        <Button variant="subtle" onClick={onDismiss} className={classes.button}>
          Continue vertically?
        </Button>
      </div>
    </div>
  );
};

const meta: Meta<typeof PortraitWarningForStory> = {
  title: 'Common components/PortraitWarning',
  component: PortraitWarningForStory,
  decorators: [
    Story => (
      <div style={{ width: '100vw', height: '100vh', background: '#1a1a1a', position: 'relative' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof PortraitWarningForStory>;

export const Default: Story = {
  args: {
    onDismiss: () => console.log('Dismissed'),
  },
};
