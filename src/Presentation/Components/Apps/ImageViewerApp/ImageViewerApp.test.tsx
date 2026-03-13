// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

vi.mock('framer-motion', async () => await import('@/Shared/Testing/__mocks__/framer-motion.mock'));

vi.mock('react-icons/vsc', () => ({
  VscFolder: () => <svg data-testid="icon-folder" />,
  VscFolderOpened: () => <svg />,
  VscFilePdf: () => <svg />,
  VscFile: () => <svg />,
  VscMarkdown: () => <svg />,
  VscFileMedia: () => <svg data-testid="icon-media" />,
  VscFileCode: () => <svg />,
  VscJson: () => <svg />,
}));

const folderDesktop: FolderNode = {
  id: 'folder-desktop',
  name: 'Desktop',
  type: 'folder',
  parentId: null,
  children: ['file-photo'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const filePhoto: FileNode = {
  id: 'file-photo',
  name: 'photo.jpg',
  type: 'file',
  parentId: 'folder-desktop',
  content: '',
  mimeType: 'image/jpeg',
  url: 'Desktop/photo.jpg',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockDesktopStore = {
  fsNodes: [folderDesktop, filePhoto],
};

vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockDesktopStore) => unknown) =>
    selector(mockDesktopStore),
}));

const mockImageViewerState: Record<
  string,
  { userZoom: number; calculatedZoom: number; fitToWindow: boolean }
> = {};
const mockStoreActions = {
  getUserZoom: (id: string) => mockImageViewerState[id]?.userZoom ?? 100,
  getCalculatedZoom: (id: string) => mockImageViewerState[id]?.calculatedZoom ?? 100,
  getFitToWindow: (id: string) => mockImageViewerState[id]?.fitToWindow ?? true,
  getDisplayZoom: (id: string) => {
    const state = mockImageViewerState[id];
    if (!state) return 100;
    return state.fitToWindow ? state.calculatedZoom : state.userZoom;
  },
  setUserZoom: vi.fn((id: string, zoom: number) => {
    mockImageViewerState[id] = {
      ...(mockImageViewerState[id] ?? { userZoom: 100, calculatedZoom: 100, fitToWindow: true }),
      userZoom: zoom,
      fitToWindow: false,
    };
  }),
  setFitToWindow: vi.fn((id: string, fitToWindow: boolean) => {
    mockImageViewerState[id] = {
      ...(mockImageViewerState[id] ?? { userZoom: 100, calculatedZoom: 100, fitToWindow: true }),
      fitToWindow,
    };
  }),
  updateCalculatedZoom: vi.fn((id: string) => {
    mockImageViewerState[id] = {
      ...(mockImageViewerState[id] ?? { userZoom: 100, calculatedZoom: 100, fitToWindow: true }),
      calculatedZoom: 50,
    };
  }),
  reset: vi.fn((id: string) => {
    mockImageViewerState[id] = { userZoom: 100, calculatedZoom: 100, fitToWindow: true };
  }),
};

vi.mock('@presentation/Components/Apps/ImageViewerApp/imageViewerStore', () => ({
  useImageViewerStore: (selector: (s: typeof mockStoreActions) => unknown) =>
    selector(mockStoreActions),
  useDisplayZoom: (id: string) => {
    const state = mockImageViewerState[id];
    if (!state) return 100;
    return state.fitToWindow ? state.calculatedZoom : state.userZoom;
  },
  useFitToWindow: (id: string) => mockImageViewerState[id]?.fitToWindow ?? true,
}));

vi.mock('@presentation/Components/Apps/ImageViewerApp/useImageViewerMenuBar', () => ({
  useImageViewerMenuBarElements: vi.fn(() => [
    { type: 'menu', label: 'File', items: [] },
    { type: 'switch', label: 'Fit to window', checked: true, onChange: vi.fn() },
    {
      type: 'slider',
      label: 'Zoom: 100%',
      min: 10,
      max: 500,
      value: 100,
      onChange: vi.fn(),
      marks: [
        { value: 25, label: '25%' },
        { value: 50, label: '50%' },
        { value: 75, label: '75%' },
        { value: 100, label: '100%' },
        { value: 200, label: '200%' },
        { value: 500, label: '500%' },
      ],
    },
  ]),
}));

const { default: ImageViewerApp } = await import('./ImageViewerApp');

const renderImageViewer = (contentData: Record<string, unknown> = {}) => {
  const win = createMockWindowEntity({ contentData });
  const notifyReady = vi.fn((payload?: Record<string, unknown>) => {
    if (payload) win.contentData = { ...(win.contentData ?? {}), ...payload };
  });
  render(<ImageViewerApp window={win} notifyReady={notifyReady} />, { wrapper });
  return { win, notifyReady };
};

describe('ImageViewerApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockImageViewerState).forEach(key => delete mockImageViewerState[key]);
  });

  describe('Display', () => {
    it('should render a placeholder when no src is provided', () => {
      renderImageViewer();

      expect(screen.getByText('apps:imageViewer.noImage')).toBeInTheDocument();
    });

    it('should render an img element when src is provided in contentData', () => {
      renderImageViewer({ src: 'Desktop/photo.jpg' });

      expect(screen.getByRole('img')).toBeInTheDocument();
    });

    it('should set the src attribute on the img', () => {
      const src = 'Desktop/photo.png';
      const base = import.meta.env.BASE_URL as string;

      renderImageViewer({ src });

      expect(screen.getByRole('img')).toHaveAttribute('src', `${base}${src}`);
    });

    it('should derive the alt text from the filename', () => {
      const src = 'Desktop/my-photo.jpg';

      renderImageViewer({ src });

      expect(screen.getByRole('img')).toHaveAttribute('alt', 'my-photo.jpg');
    });

    it('should NOT apply transform style when fitToWindow is true (default)', () => {
      renderImageViewer({ src: 'Desktop/photo.jpg' });

      const img = screen.getByRole('img');
      const style = img.getAttribute('style');
      expect(style).toBeNull();
    });
  });

  describe('File picker modal', () => {
    it('should not show the picker modal on initial render', () => {
      renderImageViewer({ src: 'Desktop/photo.jpg' });

      expect(
        screen.queryByRole('dialog', { name: 'window:fileDialog.openFile' }),
      ).not.toBeInTheDocument();
    });

    it('should show the picker modal after calling setPickerOpen', () => {
      const { win } = renderImageViewer({ src: 'Desktop/photo.jpg' });

      act(() => (win.contentData?.setPickerOpen as (() => void) | undefined)?.());

      expect(
        screen.getByRole('dialog', { name: 'window:fileDialog.openFile' }),
      ).toBeInTheDocument();
    });

    it('should show the FilePicker inside the modal when open', () => {
      const { win } = renderImageViewer();

      act(() => (win.contentData?.setPickerOpen as (() => void) | undefined)?.());

      expect(screen.getAllByText('common:labels.home').length).toBeGreaterThan(0);
    });

    it('should close the picker when Cancel is clicked', () => {
      const { win } = renderImageViewer({ src: 'Desktop/photo.jpg' });
      act(() => (win.contentData?.setPickerOpen as (() => void) | undefined)?.());
      expect(
        screen.getByRole('dialog', { name: 'window:fileDialog.openFile' }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByLabelText('common:filePicker.cancelAria'));

      expect(
        screen.queryByRole('dialog', { name: 'window:fileDialog.openFile' }),
      ).not.toBeInTheDocument();
    });

    it('should update the displayed image and close picker after a file is selected', () => {
      const { win } = renderImageViewer();
      act(() => (win.contentData?.setPickerOpen as (() => void) | undefined)?.());

      const desktopButtons = screen.getAllByText('Desktop');
      const gridDesktopBtn = desktopButtons.find(btn => btn.closest('[role="option"]'));
      fireEvent.doubleClick(gridDesktopBtn!);
      fireEvent.click(screen.getByText('photo.jpg'));
      fireEvent.click(screen.getByLabelText('common:filePicker.openSelectedAria'));

      const base = import.meta.env.BASE_URL as string;
      expect(
        screen.queryByRole('dialog', { name: 'window:fileDialog.openFile' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('img')).toHaveAttribute('src', `${base}Desktop/photo.jpg`);
    });
  });

  describe('Store integration', () => {
    it('should call reset on mount', () => {
      renderImageViewer({ src: 'Desktop/photo.jpg' });

      expect(mockStoreActions.reset).toHaveBeenCalled();
    });

    it('should call reset when a new file is selected', () => {
      const { win } = renderImageViewer();
      act(() => (win.contentData?.setPickerOpen as (() => void) | undefined)?.());

      const desktopButtons = screen.getAllByText('Desktop');
      const gridDesktopBtn = desktopButtons.find(btn => btn.closest('[role="option"]'));
      fireEvent.doubleClick(gridDesktopBtn!);
      fireEvent.click(screen.getByText('photo.jpg'));
      fireEvent.click(screen.getByLabelText('common:filePicker.openSelectedAria'));

      expect(mockStoreActions.reset).toHaveBeenCalled();
    });
  });

  describe('notifyReady', () => {
    it('should call notifyReady with setPickerOpen callback', () => {
      const { notifyReady } = renderImageViewer({ src: 'Desktop/photo.jpg' });

      expect(notifyReady).toHaveBeenCalled();
      const lastCall = notifyReady.mock.calls[notifyReady.mock.calls.length - 1];
      expect(lastCall[0]).toHaveProperty('setPickerOpen');
      expect(typeof lastCall[0]?.setPickerOpen).toBe('function');
    });
  });
});
