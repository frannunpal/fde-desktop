import type { Meta, StoryObj } from '@storybook/react-vite';
import UploaderApp from './UploaderApp';
import { makeWindow, AppWithPickerOpen, createBasicFsNodes } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof UploaderApp> = {
  title: 'Apps/UploaderApp',
  component: UploaderApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof UploaderApp>;

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Upload File',
        content: 'uploader',
        fcIcon: 'FcUpload',
        width: 640,
        height: 480,
      })}
      fsNodes={createBasicFsNodes()}
    />
  ),
};
