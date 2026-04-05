/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react';
import { Window, WindowButtonRegistryProvider, useDesktopStore } from '../index';
import type { WindowEntity, FileNode, FolderNode } from '../index';

export const TEST_TIMESTAMPS = {
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export const makeWindow = (overrides: Partial<WindowEntity> = {}): WindowEntity => {
  const content = overrides.content ?? 'notepad';
  const defaultId = `${content}-story`;

  return {
    id: defaultId,
    title: 'Test Window',
    content: 'notepad',
    x: 100,
    y: 100,
    width: 800,
    height: 600,
    minWidth: 200,
    minHeight: 150,
    isOpen: true,
    state: 'normal',
    zIndex: 1,
    ...overrides,
  };
};

export interface AppWithPickerOpenProps {
  win: WindowEntity;
  fsNodes?: Array<FileNode | FolderNode>;
  children?: ReactNode;
}

export const AppWithPickerOpen = ({ win, fsNodes = [], children }: AppWithPickerOpenProps) => {
  useDesktopStore.setState({ windows: [win], fsNodes });
  return (
    <WindowButtonRegistryProvider>
      <div style={{ position: 'relative', width: win.width, height: win.height }}>
        {children ?? <Window window={win} />}
      </div>
    </WindowButtonRegistryProvider>
  );
};

export const createBasicFsNodes = (): Array<FileNode | FolderNode> => [
  {
    id: 'desktop',
    name: 'Desktop',
    type: 'folder',
    parentId: null,
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'file-1',
    name: 'test.txt',
    type: 'file',
    content: 'Hello World',
    mimeType: 'text/plain',
    url: 'Desktop/test.txt',
    parentId: 'desktop',
    ...TEST_TIMESTAMPS,
  },
];

export const createNestedFsNodes = (): Array<FileNode | FolderNode> => [
  {
    id: 'root',
    name: 'Root',
    type: 'folder',
    parentId: null,
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'folder-1',
    name: 'Documents',
    type: 'folder',
    parentId: 'root',
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'file-1',
    name: 'notes.txt',
    type: 'file',
    content: 'My notes',
    mimeType: 'text/plain',
    url: 'Documents/notes.txt',
    parentId: 'folder-1',
    ...TEST_TIMESTAMPS,
  },
];

export const createImageFsNodes = (): Array<FileNode | FolderNode> => [
  {
    id: 'images',
    name: 'Images',
    type: 'folder',
    parentId: null,
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'image-1',
    name: 'photo.jpg',
    type: 'file',
    content: '',
    mimeType: 'image/jpeg',
    url: 'Images/photo.jpg',
    parentId: 'images',
    ...TEST_TIMESTAMPS,
  },
];

export const createDocumentFsNodes = (): Array<FileNode | FolderNode> => [
  {
    id: 'docs',
    name: 'Documents',
    type: 'folder',
    parentId: null,
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'doc-1',
    name: 'report.pdf',
    type: 'file',
    content: '',
    mimeType: 'application/pdf',
    url: 'Documents/report.pdf',
    parentId: 'docs',
    ...TEST_TIMESTAMPS,
  },
];

export const createFullFsNodes = (): Array<FileNode | FolderNode> => [
  {
    id: 'root',
    name: 'Root',
    type: 'folder',
    parentId: null,
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'desktop',
    name: 'Desktop',
    type: 'folder',
    parentId: 'root',
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'documents',
    name: 'Documents',
    type: 'folder',
    parentId: 'root',
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'images',
    name: 'Images',
    type: 'folder',
    parentId: 'root',
    children: [],
    ...TEST_TIMESTAMPS,
  },
  {
    id: 'file-1',
    name: 'readme.txt',
    type: 'file',
    content: 'Hello World',
    mimeType: 'text/plain',
    url: 'Desktop/readme.txt',
    parentId: 'desktop',
    ...TEST_TIMESTAMPS,
  },
];

// Re-export from Utils for backward compatibility
export { createMockWindowEntity } from './Utils/makeWindowEntity';
export { makeWindowInput } from './Utils/makeWindowInput';
export { createLocalStorageMock } from './__mocks__/localStorage.mock';
