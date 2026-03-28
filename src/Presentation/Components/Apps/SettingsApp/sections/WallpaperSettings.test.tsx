// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: vi.fn(selector => {
    const fsNodes = [
      {
        id: 'img1',
        name: 'wallpaper.jpg',
        type: 'file',
        mimeType: 'image/jpeg',
        url: 'Images/wallpaper.jpg',
        parentId: 'folder-images',
        content: '',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    if (typeof selector === 'function') {
      return selector({ fsNodes });
    }
    return { fsNodes };
  }),
}));

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { default: WallpaperSettings } = await import('./WallpaperSettings');

describe('WallpaperSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    useSettingsStore.setState({
      wallpaper: null,
      wallpaperModule: 'default',
    });
  });
  const placeholderImageUrl = 'https://placeholdit.com/600x400/dddddd/999999';

  it('renders wallpaper module selector', () => {
    render(<WallpaperSettings />, { wrapper });
    expect(screen.getByText('settings:wallpaper.title')).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: 'settings:wallpaper.staticImage' }),
    ).toBeInTheDocument();
  });

  it('shows current wallpaper module', () => {
    render(<WallpaperSettings />, { wrapper });
    expect(screen.getByRole('radio', { name: 'settings:wallpaper.staticImage' })).toBeChecked();
  });

  it('renders preview image', () => {
    render(<WallpaperSettings />, { wrapper });
    const preview = screen.getByAltText('settings:wallpaper.wallpaperPreview');
    expect(preview).toBeInTheDocument();
  });

  it('renders upload button', () => {
    render(<WallpaperSettings />, { wrapper });
    expect(
      screen.getByRole('button', { name: /settings:wallpaper.uploadFromDisk/i }),
    ).toBeInTheDocument();
  });

  it('renders choose from images button', () => {
    render(<WallpaperSettings />, { wrapper });
    expect(
      screen.getByRole('button', { name: /settings:wallpaper.chooseFromImages/i }),
    ).toBeInTheDocument();
  });

  it('renders reset button', () => {
    render(<WallpaperSettings />, { wrapper });
    expect(
      screen.getByRole('button', { name: /settings:wallpaper.resetToDefault/i }),
    ).toBeInTheDocument();
  });

  it('opens file picker when choosing from images', () => {
    render(<WallpaperSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /settings:wallpaper.chooseFromImages/i }));

    expect(screen.getByRole('dialog', { name: /window:fileDialog.openFile/i })).toBeInTheDocument();
  });

  it('calls setWallpaper with URL input', () => {
    render(<WallpaperSettings />, { wrapper });

    const input = screen.getByPlaceholderText('https://example.com/image.jpg'.toString());
    fireEvent.change(input, { target: { value: placeholderImageUrl } });
    fireEvent.click(screen.getByRole('button', { name: /common:actions.apply/i }));

    expect(useSettingsStore.getState().wallpaper).toBe(placeholderImageUrl);
  });

  it('resets wallpaper when clicking reset button', () => {
    useSettingsStore.getState().setWallpaper(placeholderImageUrl);
    render(<WallpaperSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /settings:wallpaper.resetToDefault/i }));

    expect(useSettingsStore.getState().wallpaper).toBeNull();
  });

  it('shows current wallpaper in preview when set', () => {
    useSettingsStore.getState().setWallpaper(placeholderImageUrl);
    render(<WallpaperSettings />, { wrapper });

    const preview = screen.getByAltText('settings:wallpaper.wallpaperPreview') as HTMLImageElement;
    expect(preview.src).toBe(placeholderImageUrl);
  });

  it('sets wallpaper from placeholder URL via URL input', () => {
    // Arrange
    const placeholderUrl = placeholderImageUrl;
    render(<WallpaperSettings />, { wrapper });

    // Act
    const input = screen.getByPlaceholderText('https://example.com/image.jpg');
    fireEvent.change(input, { target: { value: placeholderUrl } });
    fireEvent.click(screen.getByRole('button', { name: /common:actions.apply/i }));

    // Assert
    expect(useSettingsStore.getState().wallpaper).toBe(placeholderUrl);
  });

  it('shows placeholder URL as wallpaper preview src after applying', () => {
    // Arrange
    const placeholderUrl = placeholderImageUrl;
    render(<WallpaperSettings />, { wrapper });

    // Act
    const input = screen.getByPlaceholderText('https://example.com/image.jpg');
    fireEvent.change(input, { target: { value: placeholderUrl } });
    fireEvent.click(screen.getByRole('button', { name: /common:actions.apply/i }));

    // Assert — preview img src updates to the applied URL
    const preview = screen.getByAltText('settings:wallpaper.wallpaperPreview') as HTMLImageElement;
    expect(preview.src).toBe(placeholderUrl);
  });
});
