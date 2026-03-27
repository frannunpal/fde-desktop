// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

vi.mock('framer-motion', async () => await import('@/Shared/Testing/__mocks__/framer-motion.mock'));

// Folder picker mock: renders a confirm button when opened so tests can progress to step 2
vi.mock('@presentation/Components/Shared/FilePickerApp/FilePickerApp', () => ({
  FolderPickerModal: ({
    opened,
    onConfirm,
  }: {
    opened: boolean;
    onConfirm: (id: string | null) => void;
    onCancel: () => void;
  }) => {
    if (!opened) return null;
    return <button onClick={() => onConfirm(null)}>confirm-folder</button>;
  },
}));

const mocks = vi.hoisted(() => {
  const mockCreatedFile = {
    id: 'test-file-id',
    name: 'wallpaper.jpg',
    type: 'file' as const,
    parentId: null,
    url: 'idb://test-hash',
    mimeType: 'image/jpeg',
    content: '',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCreateFileAsync = vi.fn().mockResolvedValue(mockCreatedFile);

  const mockStore = {
    fsNodes: [mockCreatedFile],
    createFileAsync: mockCreateFileAsync,
    openWindow: vi.fn(),
  };

  const mockFileSystem = {
    saveBlob: vi.fn().mockResolvedValue('idb://test-hash'),
    toBlobUrl: vi.fn().mockResolvedValue('blob:http://localhost/test'),
    getBlob: vi.fn().mockResolvedValue(null),
    isReady: vi.fn().mockReturnValue(true),
  };

  const mockOpenApp = vi.fn();

  return { mockCreatedFile, mockCreateFileAsync, mockStore, mockFileSystem, mockOpenApp };
});

vi.mock('@presentation/Store/desktopStore', () => {
  const hook = (selector: (s: typeof mocks.mockStore) => unknown) => selector(mocks.mockStore);
  hook.getState = () => mocks.mockStore;
  return {
    useDesktopStore: hook,
    fileSystem: mocks.mockFileSystem,
  };
});

vi.mock('@presentation/Hooks/useOpenApp', () => ({
  useOpenApp: vi.fn(() => mocks.mockOpenApp),
}));

vi.mock('@presentation/Hooks/useFcIcon', () => ({
  useFcIconElement: vi.fn(() => null),
}));

const { default: UploaderApp } = await import('./UploaderApp');

const renderUploader = (contentData: Record<string, unknown> = {}) => {
  const win = createMockWindowEntity({ contentData });
  const notifyReady = vi.fn((payload?: Record<string, unknown>) => {
    if (payload) win.contentData = { ...(win.contentData ?? {}), ...payload };
  });
  render(<UploaderApp window={win} notifyReady={notifyReady} />, { wrapper });
  return { win, notifyReady };
};

/** Navigate stepper to the Upload confirmation button (step 2) */
const navigateToUploadStep = () => {
  // Step 0 → 1: select a file
  const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['fake-image'], 'wallpaper.jpg', { type: 'image/jpeg' });

  act(() => {
    fireEvent.change(fileInput, { target: { files: [file] } });
  });

  // Step 1 → 2: open folder picker, then click the mock confirm button
  // The step-header button comes first, the step-content action button comes last
  const selectBtns = screen.getAllByRole('button', { name: 'apps:uploader.selectDestination' });
  const selectBtn = selectBtns[selectBtns.length - 1];

  act(() => {
    fireEvent.click(selectBtn);
  });

  // Modal is now open, click the confirm button
  fireEvent.click(screen.getByText('confirm-folder'));
};

describe('UploaderApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mocks.mockFileSystem.saveBlob.mockResolvedValue('idb://test-hash');
    mocks.mockCreateFileAsync.mockResolvedValue(mocks.mockCreatedFile);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Initial render', () => {
    it('should render the stepper on step 0', () => {
      vi.useRealTimers();
      renderUploader();
      expect(screen.getByText('apps:uploader.stepSelect')).toBeInTheDocument();
    });

    it('should show upload button in step 0', () => {
      vi.useRealTimers();
      renderUploader();
      const elements = screen.getAllByText('apps:uploader.clickToUpload');
      expect(elements.length).toBeGreaterThan(0);
    });

    it('should show destination step', () => {
      vi.useRealTimers();
      renderUploader();
      expect(screen.getByText('apps:uploader.stepDestination')).toBeInTheDocument();
    });
  });

  describe('Upload flow', () => {
    it('calls createFile with the idb:// url returned by saveBlob', async () => {
      // Arrange
      renderUploader();
      navigateToUploadStep();

      // Act — click Upload and advance fake timers past the progress loop + done delay
      const uploadBtn = screen.getByText('apps:uploader.upload');
      fireEvent.click(uploadBtn);

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      // Assert — createFileAsync was called with the idb:// url as 4th argument
      expect(mocks.mockCreateFileAsync).toHaveBeenCalledWith(
        'wallpaper.jpg',
        '',
        null,
        'idb://test-hash',
      );
    });

    it('Open File button calls openApp with image-viewer and idb:// src', async () => {
      // Arrange
      renderUploader();
      navigateToUploadStep();

      fireEvent.click(screen.getByText('apps:uploader.upload'));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      // After all timers run, the success screen is shown
      expect(screen.getByText('apps:uploader.openFile')).toBeInTheDocument();

      // Act — click Open File
      act(() => {
        fireEvent.click(screen.getByText('apps:uploader.openFile'));
      });

      // Assert — openApp called with image-viewer and the idb:// src from node.url
      expect(mocks.mockOpenApp).toHaveBeenCalledWith(
        'image-viewer',
        expect.objectContaining({
          contentData: expect.objectContaining({ src: 'idb://test-hash' }),
        }),
      );
    });
  });
});
