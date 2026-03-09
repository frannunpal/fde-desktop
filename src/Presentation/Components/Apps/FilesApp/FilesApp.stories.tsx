import type { Meta, StoryObj } from '@storybook/react';
import FilesApp from './FilesApp';
import { makeWindow, AppWithPickerOpen, createNestedFsNodes } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof FilesApp> = {
  title: 'Apps/FilesApp',
  component: FilesApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof FilesApp>;

const fsNodes = createNestedFsNodes();

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Files',
        content: 'files',
        fcIcon: 'FcOpenedFolder',
        width: 700,
        height: 480,
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const EmptyFolder: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Files',
        content: 'files',
        fcIcon: 'FcOpenedFolder',
        width: 700,
        height: 480,
      })}
      fsNodes={[]}
    />
  ),
};
