import type { Meta, StoryObj } from '@storybook/react-vite';
import DownloadProgress from './DownloadProgress';
import type { DownloadState } from '@presentation/Hooks/useDownload';

const meta: Meta<typeof DownloadProgress> = {
  title: 'Shared/DownloadProgress',
  component: DownloadProgress,
  parameters: { layout: 'centered' },
  argTypes: {
    ariaLabel: { control: 'text', description: 'Accessible label for the progress bar' },
    minDisplayTime: {
      control: { type: 'number', min: 0, max: 5000 },
      description: 'Minimum display time in ms before hiding after completion',
    },
  },
};

export default meta;
type Story = StoryObj<typeof DownloadProgress>;

const idleState: DownloadState = {
  status: 'idle',
  loaded: 0,
  total: null,
  percent: null,
  error: null,
};
const downloadingState: DownloadState = {
  status: 'downloading',
  loaded: 512000,
  total: 1024000,
  percent: 50,
  error: null,
};
const doneState: DownloadState = {
  status: 'done',
  loaded: 1024000,
  total: 1024000,
  percent: 100,
  error: null,
};
const errorState: DownloadState = {
  status: 'error',
  loaded: 256000,
  total: 1024000,
  percent: 25,
  error: 'Network error',
};

export const Idle: Story = {
  args: {
    state: idleState,
  },
};

export const Downloading: Story = {
  args: {
    state: downloadingState,
  },
};

export const Done: Story = {
  args: {
    state: doneState,
    minDisplayTime: 0,
  },
};

export const Error: Story = {
  args: {
    state: errorState,
  },
};
