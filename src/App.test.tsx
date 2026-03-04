// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';
import type { FileNode } from '@/Shared/Interfaces/FileNode';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

vi.mock('@shared/Constants/Animations', async importOriginal => {
  const actual = await importOriginal<typeof import('@shared/Constants/Animations')>();
  return {
    ...actual,
    randomWindowPosition: () => ({ x: 100, y: 200 }),
  };
});

vi.mock('@presentation/Hooks/useOpenApp', () => ({
  useOpenApp: () => mockOpenApp,
}));

vi.mock('@presentation/Hooks/useNotifications', () => ({
  useNotifications: () => ({
    notify: mockNotify,
    notifications: [],
    dismiss: vi.fn(),
    addNotification: mockNotify,
    removeNotification: vi.fn(),
  }),
}));

const mockOpenApp = vi.fn();
const mockNotify = vi.fn();

const { useDesktopStore } = await import('@presentation/Store/desktopStore');
const { default: App } = await import('./App');

const createMockFile = (overrides: Partial<FileNode>): FileNode => ({
  id: 'file-test',
  name: 'test.txt',
  type: 'file',
  content: 'hello',
  mimeType: 'text/plain',
  url: 'Desktop/test.txt',
  parentId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const createMockFolder = (id: string) => ({
  id,
  name: 'Desktop',
  type: 'folder' as const,
  parentId: null,
  children: [],
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('App.tsx - handleOpenApp', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
    mockOpenApp.mockClear();
    mockNotify.mockClear();

    useDesktopStore.setState({
      windows: [],
      icons: [],
      fsNodes: [createMockFolder('folder-desktop')],
    } as any);
  });

  describe('when opening a .md file from desktop icon', () => {
    it('should call openApp with correct appId and contentData for markdown files', async () => {
      const mdFile = createMockFile({
        id: 'file-notes',
        name: 'notes.md',
        mimeType: 'text/markdown',
        url: 'Desktop/notes.md',
      });

      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop'), mdFile],
        icons: [
          {
            id: 'icon-notes',
            name: 'notes.md',
            icon: '📄',
            appId: 'notepad',
            nodeId: 'file-notes',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'notes.md' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'notepad',
          expect.objectContaining({
            contentData: {
              url: 'Desktop/notes.md',
              initialName: 'notes.md',
              fileId: 'file-notes',
            },
          }),
        );
      });
    });
  });

  describe('when opening a .jpg file from desktop icon', () => {
    it('should call openApp with image-viewer and correct contentData', async () => {
      const jpgFile = createMockFile({
        id: 'file-photo',
        name: 'photo.jpg',
        mimeType: 'image/jpeg',
        url: 'Images/photo.jpg',
      });

      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop'), jpgFile],
        icons: [
          {
            id: 'icon-photo',
            name: 'photo.jpg',
            icon: '📄',
            appId: 'image-viewer',
            nodeId: 'file-photo',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'photo.jpg' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'image-viewer',
          expect.objectContaining({
            contentData: { src: 'Images/photo.jpg' },
          }),
        );
      });
    });
  });

  describe('when opening a .pdf file from desktop icon', () => {
    it('should call openApp with pdf app and correct contentData', async () => {
      const pdfFile = createMockFile({
        id: 'file-cv',
        name: 'CV_2026.pdf',
        mimeType: 'application/pdf',
        url: 'Desktop/CV_2026.pdf',
      });

      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop'), pdfFile],
        icons: [
          {
            id: 'icon-cv',
            name: 'CV_2026.pdf',
            icon: '📄',
            appId: 'pdf',
            nodeId: 'file-cv',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'CV_2026.pdf' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'pdf',
          expect.objectContaining({
            contentData: { src: 'Desktop/CV_2026.pdf' },
          }),
        );
      });
    });
  });

  describe('when appId mismatch occurs', () => {
    it('should use calculated appId from getAppIdForMime and show notification', async () => {
      const mdFile = createMockFile({
        id: 'file-notes',
        name: 'notes.md',
        mimeType: 'text/markdown',
        url: 'Desktop/notes.md',
      });

      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop'), mdFile],
        icons: [
          {
            id: 'icon-notes',
            name: 'notes.md',
            icon: '📄',
            appId: 'image-viewer',
            nodeId: 'file-notes',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'notes.md' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'notepad',
          expect.objectContaining({
            contentData: expect.objectContaining({
              url: 'Desktop/notes.md',
              initialName: 'notes.md',
            }),
          }),
        );

        expect(mockNotify).toHaveBeenCalledWith(
          'File type mismatch',
          expect.stringContaining('notepad'),
          { fcIcon: 'FcWarning' },
        );
      });
    });
  });

  describe('when file type is not supported', () => {
    it('should show notification and not open any app for .zip files', async () => {
      const zipFile = createMockFile({
        id: 'file-archive',
        name: 'archive.zip',
        mimeType: 'application/zip',
        url: 'Desktop/archive.zip',
      });

      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop'), zipFile],
        icons: [
          {
            id: 'icon-archive',
            name: 'archive.zip',
            icon: '📄',
            appId: 'files',
            nodeId: 'file-archive',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'archive.zip' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).not.toHaveBeenCalled();

        expect(mockNotify).toHaveBeenCalledWith(
          'Unsupported file type',
          'The type of file you are trying to open is not supported currently',
          { fcIcon: 'FcWarning' },
        );
      });
    });
  });

  describe('when opening a folder', () => {
    it('should open FilesApp with initialFolderId', async () => {
      const folder = createMockFolder('folder-documents');

      useDesktopStore.setState({
        fsNodes: [folder],
        icons: [
          {
            id: 'icon-documents',
            name: 'Documents',
            icon: '📁',
            appId: 'files',
            nodeId: 'folder-documents',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'Documents' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'files',
          expect.objectContaining({
            contentData: { initialFolderId: 'folder-documents' },
          }),
        );
      });
    });
  });

  describe('edge cases', () => {
    it('should handle file without url by using name as fallback', async () => {
      const fileWithoutUrl = createMockFile({
        id: 'file-test',
        name: 'test.txt',
        url: undefined,
        mimeType: 'text/plain',
      });

      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop'), fileWithoutUrl],
        icons: [
          {
            id: 'icon-test',
            name: 'test.txt',
            icon: '📄',
            appId: 'notepad',
            nodeId: 'file-test',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'test.txt' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'notepad',
          expect.objectContaining({
            contentData: expect.objectContaining({
              url: undefined,
              initialName: 'test.txt',
            }),
          }),
        );
      });
    });

    it('should not crash when node is undefined', async () => {
      useDesktopStore.setState({
        fsNodes: [createMockFolder('folder-desktop')],
        icons: [
          {
            id: 'icon-missing',
            name: 'MissingFile.txt',
            icon: '📄',
            appId: 'notepad',
            nodeId: 'non-existent-id',
            x: 20,
            y: 20,
          },
        ],
      } as any);

      render(<App />);
      const icon = screen.getByRole('button', { name: 'MissingFile.txt' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith('notepad', { contentData: undefined });
      });
    });
  });
});
