import type { Meta, StoryObj } from '@storybook/react-vite';
import FilesApp from './FilesApp';
import CreateItemContextMenu from '../../ContextMenu/CreateItemContextMenu';
import { makeWindow, AppWithPickerOpen, createNestedFsNodes } from '@/Shared/Testing/Storybook';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useEffect } from 'react';
import type { DesktopSortMode } from '@/Shared/Utils/sortNodes';

const meta: Meta<typeof FilesApp> = {
  title: 'Apps/FilesApp',
  component: FilesApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof FilesApp>;

const fsNodes = createNestedFsNodes();

const FilesAppWithSort = ({ sortMode }: { sortMode?: DesktopSortMode } = {}) => {
  useEffect(() => {
    if (sortMode) {
      useDesktopStore.setState({ filesSortMode: sortMode });
    }
  }, [sortMode]);

  return (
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
  );
};

const FilesAppWithContextMenuOpen = ({ sortMode }: { sortMode?: DesktopSortMode } = {}) => {
  useEffect(() => {
    if (sortMode) {
      useDesktopStore.setState({ filesSortMode: sortMode });
    }
    const timer = setTimeout(() => {
      useDesktopStore.setState({
        contextMenu: { x: 160, y: 120, owner: 'files' },
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [sortMode]);

  return (
    <>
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
      <CreateItemContextMenu
        owner="files"
        parentId="folder-documents"
        currentPath="/home/Documents"
      />
    </>
  );
};

export const Default: Story = {
  render: () => <FilesAppWithSort />,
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

// ── Sort Mode Stories (with context menu visible) ────────────────────────────────

export const SortDefault: Story = {
  render: () => <FilesAppWithContextMenuOpen sortMode="default" />,
};

export const SortNameAsc: Story = {
  render: () => <FilesAppWithContextMenuOpen sortMode="name-asc" />,
};

export const SortNameDesc: Story = {
  render: () => <FilesAppWithContextMenuOpen sortMode="name-desc" />,
};

export const SortByType: Story = {
  render: () => <FilesAppWithContextMenuOpen sortMode="type" />,
};
