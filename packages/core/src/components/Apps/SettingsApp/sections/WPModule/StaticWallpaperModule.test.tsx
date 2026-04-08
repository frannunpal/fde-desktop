// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import StaticWallpaperModule from './StaticWallpaperModule';
import 'fake-indexeddb/auto';

const theme = createTheme({});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

const { mockSaveBlob } = vi.hoisted(() => ({
  mockSaveBlob: vi.fn().mockResolvedValue('idb://test-hash'),
}));

vi.mock('../../../../../stores/desktopStore', () => ({
  fileSystem: { saveBlob: mockSaveBlob },
}));

const mockSettingsStore = {
  wallpaper: null as string | null,
  wallpaperModule: 'default',
  setWallpaper: vi.fn(),
  setWallpaperModule: vi.fn(),
};

vi.mock('../../../../../stores/settingsStore', () => ({
  useSettingsStore: (selector: (s: typeof mockSettingsStore) => unknown) =>
    selector(mockSettingsStore),
}));

vi.mock('../../../../../hooks/useResolvedUrl', () => ({
  useResolvedUrl: () => '/Images/wallpaper.jpg',
}));

vi.mock('../../../../Shared/FilePickerApp/FilePickerApp', () => ({
  FilePickerModal: () => null,
}));

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

describe('StaticWallpaperModule', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.wallpaper = null;
    mockSettingsStore.wallpaperModule = 'default';
  });

  it('renders wallpaper preview image when wallpaper is null', () => {
    render(<StaticWallpaperModule />, { wrapper: Wrapper });
    expect(screen.getByAltText('wallpaper.wallpaperPreview')).toBeInTheDocument();
  });

  it('renders default wallpaper image when stored wallpaper is a CSS gradient (from previous gradient mode)', () => {
    mockSettingsStore.wallpaper = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    render(<StaticWallpaperModule />, { wrapper: Wrapper });

    // When wallpaper is a gradient but we're in static image mode,
    // show default wallpaper image instead of the gradient
    expect(screen.getByAltText('wallpaper.wallpaperPreview')).toBeInTheDocument();
  });

  it('renders upload and choose buttons', () => {
    render(<StaticWallpaperModule />, { wrapper: Wrapper });
    expect(screen.getByText('wallpaper.chooseFromImages')).toBeInTheDocument();
    expect(screen.getByText('wallpaper.uploadFromDisk')).toBeInTheDocument();
  });

  it('renders URL input', () => {
    render(<StaticWallpaperModule />, { wrapper: Wrapper });
    expect(screen.getByLabelText('wallpaper.uploadAria')).toBeInTheDocument();
  });

  it('Apply button is disabled when URL input is empty', () => {
    render(<StaticWallpaperModule />, { wrapper: Wrapper });
    const applyButton = screen.getByText('common:actions.apply').closest('button');
    expect(applyButton).toBeDisabled();
  });

  it('typing a URL and clicking Apply calls setWallpaper and setWallpaperModule', () => {
    render(<StaticWallpaperModule />, { wrapper: Wrapper });

    // The URL TextInput has placeholder text; the file input has the uploadAria label
    const input = screen.getByPlaceholderText('https://example.com/image.jpg') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'https://example.com/image.jpg' } });

    const applyButton = screen.getByText('common:actions.apply').closest('button')!;
    fireEvent.click(applyButton);

    expect(mockSettingsStore.setWallpaper).toHaveBeenCalledWith('https://example.com/image.jpg');
    expect(mockSettingsStore.setWallpaperModule).toHaveBeenCalledWith('default');
  });

  it('clicking Apply with only whitespace does not call setWallpaper', () => {
    render(<StaticWallpaperModule />, { wrapper: Wrapper });

    const input = screen.getByPlaceholderText('https://example.com/image.jpg') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '   ' } });

    // Apply button remains disabled when input only has whitespace (trimmed to empty)
    const applyButton = screen.getByText('common:actions.apply').closest('button')!;
    expect(applyButton).toBeDisabled();
  });

  it('file upload calls saveBlob and sets wallpaper with returned idb:// URL', async () => {
    const { container } = render(<StaticWallpaperModule />, { wrapper: Wrapper });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['content'], 'test.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(mockSaveBlob).toHaveBeenCalledWith(file);
      expect(mockSettingsStore.setWallpaper).toHaveBeenCalledWith('idb://test-hash');
      expect(mockSettingsStore.setWallpaperModule).toHaveBeenCalledWith('default');
    });
  });
});
