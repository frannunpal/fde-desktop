// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

vi.mock('framer-motion', async () => await import('@/Shared/Testing/__mocks__/framer-motion.mock'));

const mockFileSystem = {
  saveBlob: vi.fn().mockResolvedValue('idb://test-hash'),
  toBlobUrl: vi.fn().mockResolvedValue('blob:http://localhost/test'),
  getBlob: vi.fn().mockResolvedValue(null),
  isReady: vi.fn().mockReturnValue(true),
};

const mockStore = {
  fsNodes: [],
  createFile: vi.fn(() => ({
    id: 'test-file-id',
    name: 'test.txt',
    type: 'file',
    parentId: null,
    url: 'idb://test-key',
    createdAt: new Date(),
    updatedAt: new Date(),
  })),
  openWindow: vi.fn(),
};

vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockStore) => unknown) => selector(mockStore),
  fileSystem: mockFileSystem,
}));

vi.mock('@presentation/Hooks/useOpenApp', () => ({
  useOpenApp: vi.fn(() => vi.fn()),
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

describe('UploaderApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Initial render', () => {
    it('should render the stepper on step 0', () => {
      renderUploader();
      expect(screen.getByText('apps:uploader.stepSelect')).toBeInTheDocument();
    });

    it('should show upload button in step 0', () => {
      renderUploader();
      const elements = screen.getAllByText('apps:uploader.clickToUpload');
      expect(elements.length).toBeGreaterThan(0);
    });

    it('should show destination step', () => {
      renderUploader();
      expect(screen.getByText('apps:uploader.stepDestination')).toBeInTheDocument();
    });
  });
});
