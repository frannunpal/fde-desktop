// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { setupDesktopTest } from '@/Shared/Testing/Utils/setupDesktopTest';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';
import { mockUseNotifications, createOpenAppMock } from '@/Shared/Testing/__mocks__/hooks.mock';
import {
  setTestState,
  createTestFileState,
  createTestFolderState,
  createDefaultTestState,
  createMockFileNode,
  createMockFolderNode,
} from '@/Shared/Testing/Utils/testHelpers';

const localStorageMock = setupDesktopTest();

const mockOpenApp = createOpenAppMock();
const mockNotify = vi.fn();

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
    ...mockUseNotifications(),
    notify: mockNotify,
    addNotification: mockNotify,
  }),
}));

const { useDesktopStore } = await import('@presentation/Store/desktopStore');
const { default: App } = await import('./App');

describe('App.tsx - handleOpenApp', () => {
  beforeEach(() => {
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ sha: '', folders: [], files: [] }), { status: 200 }),
    );
    resetDesktopStore(useDesktopStore, localStorageMock);
    mockOpenApp.mockClear();
    mockNotify.mockClear();

    setTestState(useDesktopStore, createDefaultTestState());
  });

  describe('when opening a .md file from desktop icon', () => {
    it('should call openApp with correct appId and contentData for markdown files', async () => {
      const mdFile = createMockFileNode({
        id: 'file-notes',
        name: 'notes.md',
        mimeType: 'text/markdown',
        url: 'Desktop/notes.md',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: mdFile,
          appId: 'notepad',
        }),
      );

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
      const jpgFile = createMockFileNode({
        id: 'file-photo',
        name: 'photo.jpg',
        mimeType: 'image/jpeg',
        url: 'Images/photo.jpg',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: jpgFile,
          appId: 'image-viewer',
        }),
      );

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
      const pdfFile = createMockFileNode({
        id: 'file-cv',
        name: 'CV_2026.pdf',
        mimeType: 'application/pdf',
        url: 'Desktop/CV_2026.pdf',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: pdfFile,
          appId: 'pdf',
        }),
      );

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
      const mdFile = createMockFileNode({
        id: 'file-notes',
        name: 'notes.md',
        mimeType: 'text/markdown',
        url: 'Desktop/notes.md',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: mdFile,
          appId: 'image-viewer',
        }),
      );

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
          { fcIcon: 'FcDeleteRow' },
        );
      });
    });
  });

  describe('when file type is not supported', () => {
    it('should show notification and not open any app for unsupported file types', async () => {
      const unsupportedFile = createMockFileNode({
        id: 'file-video',
        name: 'video.mp4',
        mimeType: 'video/mp4',
        url: 'Desktop/video.mp4',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: unsupportedFile,
          appId: 'files',
        }),
      );

      render(<App />);
      const icon = screen.getByRole('button', { name: 'video.mp4' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).not.toHaveBeenCalled();

        expect(mockNotify).toHaveBeenCalledWith(
          'Unsupported file type',
          'The type of file you are trying to open is not supported currently',
          { fcIcon: 'FcDeleteRow' },
        );
      });
    });
  });

  describe('when opening DOS bundle files', () => {
    it('should open dos-emulator for .jsdos files', async () => {
      const jsdosFile = createMockFileNode({
        id: 'file-jsdos',
        name: 'game.jsdos',
        mimeType: 'application/jsdos',
        url: 'Games/game.jsdos',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: jsdosFile,
          appId: 'files',
        }),
      );

      render(<App />);
      const icon = screen.getByRole('button', { name: 'game.jsdos' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'dos-emulator',
          expect.objectContaining({
            contentData: {
              autoLoad: {
                url: 'Games/game.jsdos',
                name: 'game.jsdos',
              },
            },
          }),
        );
      });
    });

    it('should open dos-emulator for .zip files', async () => {
      const zipFile = createMockFileNode({
        id: 'file-zip',
        name: 'archive.zip',
        mimeType: 'application/zip',
        url: 'Games/archive.zip',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: zipFile,
          appId: 'files',
        }),
      );

      render(<App />);
      const icon = screen.getByRole('button', { name: 'archive.zip' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith(
          'dos-emulator',
          expect.objectContaining({
            contentData: {
              autoLoad: {
                url: 'Games/archive.zip',
                name: 'archive.zip',
              },
            },
          }),
        );
      });
    });
  });

  describe('when opening a folder', () => {
    it('should open FilesApp with initialFolderId', async () => {
      const folder = createMockFolderNode('folder-documents', { name: 'Documents' });

      setTestState(
        useDesktopStore,
        createTestFolderState({
          folder,
          appId: 'files',
        }),
      );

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
      const fileWithoutUrl = createMockFileNode({
        id: 'file-test',
        name: 'test.txt',
        url: undefined,
        mimeType: 'text/plain',
      });

      setTestState(
        useDesktopStore,
        createTestFileState({
          file: fileWithoutUrl,
          appId: 'notepad',
        }),
      );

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
      setTestState(useDesktopStore, {
        windows: [],
        fsNodes: [createMockFolderNode('folder-desktop', { name: 'Desktop' })],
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
      });

      render(<App />);
      const icon = screen.getByRole('button', { name: 'MissingFile.txt' });
      fireEvent.doubleClick(icon);

      await waitFor(() => {
        expect(mockOpenApp).toHaveBeenCalledWith('notepad', { contentData: undefined });
      });
    });
  });
});
