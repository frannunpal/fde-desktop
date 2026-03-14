import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import { MantineProvider } from '@mantine/core';
import CreateItemContextMenu from './CreateItemContextMenu';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';

const PARENT_ID = 'folder-desktop';

const mockFile: FSNode = {
  id: 'file-1',
  name: 'my-document.txt',
  type: 'file',
  parentId: PARENT_ID,
  content: '',
  mimeType: 'text/plain',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockFolder: FSNode = {
  id: 'folder-1',
  name: 'My Projects',
  type: 'folder',
  parentId: PARENT_ID,
  children: [],
  iconName: undefined,
  iconColor: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
};

interface StoreSetupProps {
  contextMenu?: Partial<{ x: number; y: number; owner: string; targetNodeId?: string }>;
  fsNodes?: FSNode[];
  clipboard?: { content: FSNode[]; action: 'copy' | 'cut' | null };
  desktopSortMode?: 'default' | 'name-asc' | 'name-desc' | 'type';
  filesSortMode?: 'default' | 'name-asc' | 'name-desc' | 'type';
}

const StoreSetup = ({
  contextMenu,
  fsNodes,
  clipboard,
  desktopSortMode,
  filesSortMode,
}: StoreSetupProps) => {
  useEffect(() => {
    useDesktopStore.setState({
      contextMenu: { x: 160, y: 120, owner: 'desktop', ...contextMenu },
      fsNodes: fsNodes ?? [],
      clipboard: clipboard ?? { content: [], action: null },
      desktopSortMode: desktopSortMode ?? 'default',
      filesSortMode: filesSortMode ?? 'default',
    });
  }, [clipboard, contextMenu, fsNodes, desktopSortMode, filesSortMode]);
  return null;
};

const meta: Meta<typeof CreateItemContextMenu> = {
  title: 'Common components/CreateItemContextMenu',
  component: CreateItemContextMenu,
  parameters: { layout: 'centered' },
  decorators: [
    Story => (
      <MantineProvider>
        <div
          style={{
            width: 400,
            height: 300,
            background: '#f5f5f5',
            borderRadius: 8,
            position: 'relative',
          }}
        >
          <Story />
        </div>
      </MantineProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof CreateItemContextMenu>;

// Empty space right-click: shows Create folder / Create new file
export const CreateMode: Story = {
  render: () => (
    <>
      <StoreSetup />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

// Empty space right-click with clipboard content: shows Paste option
export const CreateModeWithPaste: Story = {
  render: () => (
    <>
      <StoreSetup clipboard={{ content: [mockFile], action: 'copy' }} fsNodes={[mockFile]} />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

// Right-click on a file: shows file name + Cut / Copy / Delete
export const TargetFile: Story = {
  render: () => (
    <>
      <StoreSetup contextMenu={{ targetNodeId: mockFile.id }} fsNodes={[mockFile]} />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

// Right-click on a file: shows file name + Cut / Copy / Delete
export const TargetFileWithPaste: Story = {
  render: () => (
    <>
      <StoreSetup
        clipboard={{ content: [mockFile], action: 'copy' }}
        contextMenu={{ targetNodeId: mockFile.id }}
        fsNodes={[mockFile]}
      />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

// Right-click on a folder: shows folder name + Cut / Copy / Delete
export const TargetFolder: Story = {
  render: () => (
    <>
      <StoreSetup contextMenu={{ targetNodeId: mockFolder.id }} fsNodes={[mockFolder]} />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

// ── Sort Mode Stories (Desktop) ────────────────────────────────────────────────

export const DesktopSortDefault: Story = {
  render: () => (
    <>
      <StoreSetup desktopSortMode="default" />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

export const DesktopSortNameAsc: Story = {
  render: () => (
    <>
      <StoreSetup desktopSortMode="name-asc" />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

export const DesktopSortNameDesc: Story = {
  render: () => (
    <>
      <StoreSetup desktopSortMode="name-desc" />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

export const DesktopSortByType: Story = {
  render: () => (
    <>
      <StoreSetup desktopSortMode="type" />
      <CreateItemContextMenu owner="desktop" parentId={PARENT_ID} currentPath="/home/Desktop" />
    </>
  ),
};

// ── Sort Mode Stories (Files App) ──────────────────────────────────────────────

export const FilesSortDefault: Story = {
  render: () => (
    <>
      <StoreSetup contextMenu={{ owner: 'files' }} filesSortMode="default" />
      <CreateItemContextMenu
        owner="files"
        parentId="folder-documents"
        currentPath="/home/Documents"
      />
    </>
  ),
};

export const FilesSortNameAsc: Story = {
  render: () => (
    <>
      <StoreSetup contextMenu={{ owner: 'files' }} filesSortMode="name-asc" />
      <CreateItemContextMenu
        owner="files"
        parentId="folder-documents"
        currentPath="/home/Documents"
      />
    </>
  ),
};

export const FilesSortNameDesc: Story = {
  render: () => (
    <>
      <StoreSetup contextMenu={{ owner: 'files' }} filesSortMode="name-desc" />
      <CreateItemContextMenu
        owner="files"
        parentId="folder-documents"
        currentPath="/home/Documents"
      />
    </>
  ),
};

export const FilesSortByType: Story = {
  render: () => (
    <>
      <StoreSetup contextMenu={{ owner: 'files' }} filesSortMode="type" />
      <CreateItemContextMenu
        owner="files"
        parentId="folder-documents"
        currentPath="/home/Documents"
      />
    </>
  ),
};
