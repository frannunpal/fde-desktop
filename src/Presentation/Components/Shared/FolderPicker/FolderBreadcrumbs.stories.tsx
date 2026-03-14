import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { FolderBreadcrumbs } from './FolderBreadcrumbs';
import { mockFsNodes } from './mockFsNodes';

const meta: Meta<typeof FolderBreadcrumbs> = {
  title: 'Shared/FolderPicker/FolderBreadcrumbs',
  component: FolderBreadcrumbs,
  parameters: { layout: 'centered' },
  argTypes: {
    currentFolderId: {
      control: 'select',
      options: [
        null,
        'folder-desktop',
        'folder-documents',
        'folder-projects',
        'folder-work',
        'folder-react-app',
      ],
      description: 'Currently active folder ID',
    },
  },
};

export default meta;
type Story = StoryObj<typeof FolderBreadcrumbs>;

const InteractiveWrapper = ({ currentFolderId: initial }: { currentFolderId: string | null }) => {
  const [currentFolderId, setCurrentFolderId] = useState(initial);
  return (
    <FolderBreadcrumbs
      currentFolderId={currentFolderId}
      fsNodes={mockFsNodes}
      onNavigate={setCurrentFolderId}
    />
  );
};

export const Root: Story = {
  args: { currentFolderId: null },
  render: args => <InteractiveWrapper currentFolderId={args.currentFolderId ?? null} />,
};

export const Nested: Story = {
  args: { currentFolderId: 'folder-react-app' },
  render: args => <InteractiveWrapper currentFolderId={args.currentFolderId ?? null} />,
};
