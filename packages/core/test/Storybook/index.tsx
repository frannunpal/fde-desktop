import { useEffect, type ReactNode } from 'react';
import { Window } from '../../src/components/Window/Window';
import { WindowButtonRegistryProvider } from '../../src/hooks/useWindowButtonRegistry';
import { useDesktopStore } from '../../src/stores/desktopStore';
import type { WindowEntity } from '../../src/interfaces/WindowEntity';
import type { FileNode, FolderNode } from '../../src/interfaces';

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

export const TEST_TIMESTAMPS = {
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export function createMockFileNode(overrides: Partial<FileNode> = {}): FileNode {
  return {
    id: 'test-file-id',
    name: 'test-file.txt',
    type: 'file',
    content: '',
    mimeType: 'text/plain',
    url: 'Desktop/test-file.txt',
    parentId: null,
    ...TEST_TIMESTAMPS,
    ...overrides,
  };
}

export function createMockFolderNode(id: string, overrides: Partial<FolderNode> = {}): FolderNode {
  return {
    id,
    name: 'TestFolder',
    type: 'folder',
    parentId: null,
    children: [],
    ...TEST_TIMESTAMPS,
    ...overrides,
  };
}

export interface AppWithPickerOpenProps {
  win: WindowEntity;
  fsNodes?: Array<FileNode | FolderNode>;
  children?: ReactNode;
}

const AppWithPickerOpen = ({ win, fsNodes = [], children }: AppWithPickerOpenProps) => {
  useEffect(() => {
    useDesktopStore.setState({ windows: [win], fsNodes });
    return () => {
      useDesktopStore.setState({ windows: [], fsNodes: [] });
    };
  }, [win, fsNodes]);

  return (
    <WindowButtonRegistryProvider>
      <div style={{ position: 'relative', width: win.width, height: win.height }}>
        {children ?? <Window window={win} />}
      </div>
    </WindowButtonRegistryProvider>
  );
};

export default AppWithPickerOpen;

// Factory functions for common FS node setups
export function createBasicFsNodes(): Array<FileNode | FolderNode> {
  return [
    createMockFolderNode('folder-documents', { name: 'Documents', parentId: null }),
    createMockFolderNode('folder-images', { name: 'Images', parentId: null }),
    createMockFileNode({
      id: 'file-readme',
      name: 'readme.txt',
      parentId: null,
      mimeType: 'text/plain',
    }),
  ];
}

export function createNestedFsNodes(): Array<FileNode | FolderNode> {
  return [
    createMockFolderNode('folder-documents', {
      name: 'Documents',
      parentId: null,
      children: ['folder-projects'],
    }),
    createMockFolderNode('folder-projects', {
      name: 'Projects',
      parentId: 'folder-documents',
      children: [],
    }),
    createMockFileNode({
      id: 'file-notes',
      name: 'notes.md',
      parentId: 'folder-documents',
      mimeType: 'text/markdown',
    }),
    createMockFolderNode('folder-desktop', { name: 'Desktop', parentId: null }),
    createMockFileNode({
      id: 'file-readme',
      name: 'readme.txt',
      parentId: null,
      mimeType: 'text/plain',
    }),
  ];
}

export function createImageFsNodes(): Array<FileNode | FolderNode> {
  return [
    createMockFolderNode('folder-images', {
      name: 'Images',
      parentId: null,
      children: ['file-wallpaper', 'file-wallpaper2'],
    }),
    createMockFileNode({
      id: 'file-wallpaper',
      name: 'wallpaper.jpg',
      parentId: 'folder-images',
      mimeType: 'image/jpeg',
      url: '/Images/wallpaper.jpg',
    }),
    createMockFileNode({
      id: 'file-wallpaper2',
      name: 'wallpaper2.jpg',
      parentId: 'folder-images',
      mimeType: 'image/jpeg',
      url: '/Images/wallpaper2.jpg',
    }),
  ];
}

export function createDocumentFsNodes(): Array<FileNode | FolderNode> {
  return [
    createMockFolderNode('folder-desktop', {
      name: 'Desktop',
      parentId: null,
      children: ['file-cv'],
    }),
    createMockFileNode({
      id: 'file-cv',
      name: 'CV_2026_English.pdf',
      parentId: 'folder-desktop',
      mimeType: 'application/pdf',
      url: '/Desktop/CV_2026_English.pdf',
    }),
    createMockFolderNode('folder-documents', {
      name: 'Documents',
      parentId: null,
      children: ['file-notes'],
    }),
    createMockFileNode({
      id: 'file-notes',
      name: 'notes.md',
      parentId: 'folder-documents',
      mimeType: 'text/markdown',
      content: '# My Notes\n\nThis is a markdown file.',
    }),
  ];
}

export function createFullFsNodes(): Array<FileNode | FolderNode> {
  return [
    ...createImageFsNodes(),
    createMockFolderNode('folder-desktop', {
      name: 'Desktop',
      parentId: null,
      children: ['file-cv'],
    }),
    createMockFileNode({
      id: 'file-cv',
      name: 'CV_2026_English.pdf',
      parentId: 'folder-desktop',
      mimeType: 'application/pdf',
      url: '/Desktop/CV_2026_English.pdf',
    }),
    createMockFolderNode('folder-documents', {
      name: 'Documents',
      parentId: null,
      children: ['file-notes', 'folder-projects'],
    }),
    createMockFolderNode('folder-projects', {
      name: 'Projects',
      parentId: 'folder-documents',
      children: [],
    }),
    createMockFileNode({
      id: 'file-notes',
      name: 'notes.md',
      parentId: 'folder-documents',
      mimeType: 'text/markdown',
      content: '# My Notes\n\nThis is a markdown file.',
    }),
  ];
}
