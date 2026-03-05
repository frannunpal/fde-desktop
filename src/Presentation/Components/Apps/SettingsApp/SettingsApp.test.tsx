// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

vi.mock('./sections/WallpaperSettings', () => ({
  default: () => <div data-testid="wallpaper-section" />,
}));
vi.mock('./sections/AppearanceSettings', () => ({
  default: () => <div data-testid="appearance-section" />,
}));
vi.mock('./sections/LauncherSettings', () => ({
  default: () => <div data-testid="launcher-section" />,
}));
vi.mock('./sections/FontSettings', () => ({
  default: () => <div data-testid="font-section" />,
}));
vi.mock('./sections/ResetSettings', () => ({
  default: () => <div data-testid="reset-section" />,
}));
vi.mock('@presentation/Components/Shared/AppIcon/AppIcon', () => ({
  default: ({ fcIcon }: { fcIcon: string }) => <span data-testid={`icon-${fcIcon}`} />,
}));

const { default: SettingsApp } = await import('./SettingsApp');
const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { useCloseModalStore } = await import('@presentation/Store/closeModalStore');
const { getCloseInterceptor } = await import('@presentation/Hooks/useCloseInterceptor');

describe('SettingsApp', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
    useCloseModalStore.getState().closeModal();
  });

  it('should render all section nav items in the sidebar including All Settings', () => {
    render(<SettingsApp />, { wrapper });

    expect(screen.getByRole('button', { name: 'All Settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wallpaper' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Appearance' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launcher' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Font' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset to Default' })).toBeInTheDocument();
  });

  it('should show the overview grid when no section is active', () => {
    render(<SettingsApp />, { wrapper });

    expect(screen.getByRole('button', { name: 'Open Wallpaper settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Appearance settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Launcher settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Font settings' })).toBeInTheDocument();
  });

  it('should show WallpaperSection when Wallpaper nav item is clicked', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Wallpaper' }));

    expect(screen.getByTestId('wallpaper-section')).toBeInTheDocument();
  });

  it('should show AppearanceSection when Appearance nav item is clicked', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Appearance' }));

    expect(screen.getByTestId('appearance-section')).toBeInTheDocument();
  });

  it('should show LauncherSection when Launcher nav item is clicked', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Launcher' }));

    expect(screen.getByTestId('launcher-section')).toBeInTheDocument();
  });

  it('should show FontSection when Font nav item is clicked', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Font' }));

    expect(screen.getByTestId('font-section')).toBeInTheDocument();
  });

  it('should mark active nav item with aria-current="page"', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Font' }));

    expect(screen.getByRole('button', { name: 'Font' })).toHaveAttribute('aria-current', 'page');
  });

  it('should not have aria-current on inactive nav items', () => {
    render(<SettingsApp />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'Font' }));

    expect(screen.getByRole('button', { name: 'Wallpaper' })).not.toHaveAttribute('aria-current');
  });

  it('should hide overview when a section is active', () => {
    render(<SettingsApp />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'Launcher' }));

    expect(
      screen.queryByRole('button', { name: 'Open Wallpaper settings' }),
    ).not.toBeInTheDocument();
  });

  it('should return to overview when All Settings is clicked after navigating to a section', () => {
    render(<SettingsApp />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'Font' }));
    expect(screen.getByTestId('font-section')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Settings' }));

    expect(screen.queryByTestId('font-section')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Wallpaper settings' })).toBeInTheDocument();
  });

  it('should mark All Settings as active on initial render', () => {
    render(<SettingsApp />, { wrapper });

    expect(screen.getByRole('button', { name: 'All Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('should remove active state from All Settings when a section is selected', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Wallpaper' }));

    expect(screen.getByRole('button', { name: 'All Settings' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('should navigate to section when overview card is clicked', () => {
    render(<SettingsApp />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Open Appearance settings' }));

    expect(screen.getByTestId('appearance-section')).toBeInTheDocument();
  });

  describe('useCloseInterceptor integration', () => {
    it('should register a close interceptor on mount', () => {
      const win = createMockWindowEntity({ content: 'settings' });
      const notifyReady = vi.fn();

      render(<SettingsApp window={win} notifyReady={notifyReady} />, { wrapper });

      const interceptor = getCloseInterceptor(win.id!);
      expect(interceptor).toBeDefined();
    });

    it('should return false from interceptor when settings have unsaved changes', async () => {
      const win = createMockWindowEntity({ content: 'settings' });
      const notifyReady = vi.fn();
      const initialWallpaper = useSettingsStore.getState().wallpaper;

      // Render component (causes useEffect to run)
      await act(async () => {
        render(<SettingsApp window={win} notifyReady={notifyReady} />, { wrapper });
      });

      // Change setting to mark as dirty (causes isDirty to update, which triggers notifyReady)
      act(() => {
        useSettingsStore.getState().setWallpaper('new-wallpaper.png');
      });

      const interceptor = getCloseInterceptor(win.id!);
      const result = interceptor?.();

      expect(result).toBe(false);

      // Cleanup
      act(() => {
        useSettingsStore.getState().setWallpaper(initialWallpaper);
      });
    });

    it('should revert settings to snapshot when onDiscard is called', async () => {
      const win = createMockWindowEntity({ content: 'settings' });
      const notifyReady = vi.fn();
      const initialWallpaper = useSettingsStore.getState().wallpaper;

      render(<SettingsApp window={win} notifyReady={notifyReady} />, { wrapper });

      await act(async () => {
        useSettingsStore.getState().setWallpaper('changed-wallpaper.png');
      });

      expect(useSettingsStore.getState().wallpaper).toBe('changed-wallpaper.png');

      const interceptor = getCloseInterceptor(win.id!);
      interceptor?.();

      await act(async () => {
        useCloseModalStore.getState().onDiscard?.();
      });

      expect(useSettingsStore.getState().wallpaper).toBe(initialWallpaper);
    });
  });
});
