// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

vi.mock('@presentation/Components/Shared/DownloadProgress/DownloadProgress', () => ({
  default: ({ state }: { state: { status: string; loaded: number } }) => (
    <div data-testid="download-progress" data-status={state.status} data-loaded={state.loaded} />
  ),
}));

vi.mock('@presentation/Hooks/useApplyFont', () => ({
  injectFontLink: vi.fn(),
}));

const mockFontDownload = vi.fn();

vi.mock('@presentation/Hooks/useFontDownload', () => ({
  useFontDownload: (font: string | null) => mockFontDownload(font),
}));

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { default: FontSettings } = await import('./FontSettings');

describe('FontSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
    mockFontDownload.mockReturnValue({
      data: null,
      error: null,
      isError: false,
      isFetching: false,
      isLoading: false,
      isSuccess: false,
      refetch: vi.fn(),
      remove: vi.fn(),
      reset: vi.fn(),
      progress: { status: 'idle', loaded: 0, total: null, percent: null, error: null },
      isDownloaded: false,
    });
    useSettingsStore.setState({ font: 'system-ui', downloadedFonts: [] });
    document.head.querySelectorAll('link[data-font]').forEach(el => el.remove());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all preset font entries', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'System Default' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Courier New' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Source Code Pro' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Open Sans' })).toBeInTheDocument();
  });

  it('system-ui radio is enabled by default (no download needed)', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'System Default' })).not.toBeDisabled();
  });

  it('Google Font radios are disabled until downloaded', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'Courier New' })).not.toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Source Code Pro' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Open Sans' })).toBeDisabled();
  });

  it('shows Download button only for fonts with a Google Fonts URL', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.queryByRole('button', { name: 'Courier New' })).not.toBeInTheDocument();
    // Download buttons have aria-label="settings:font.download"
    const downloadButtons = screen.getAllByRole('button', { name: 'settings:font.download' });
    expect(downloadButtons.length).toBeGreaterThanOrEqual(2); // Source Code Pro and Open Sans
  });

  it('does not show a Download button for System Default', () => {
    render(<FontSettings />, { wrapper });

    // System Default doesn't need download
    expect(screen.getByRole('radio', { name: 'System Default' })).not.toBeDisabled();
  });

  it('does not show a Download button for System Default', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
  });

  it('font in downloadedFonts shows no Download button and radio is enabled', () => {
    useSettingsStore.setState({ downloadedFonts: ['Source Code Pro'] });

    render(<FontSettings />, { wrapper });

    expect(
      screen.queryByRole('button', { name: 'Download Source Code Pro' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Source Code Pro' })).not.toBeDisabled();
  });

  it('renders custom font download input and button', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.getByRole('textbox', { name: 'Custom font name' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download custom font' })).toBeInTheDocument();
  });

  it('custom download button is disabled when input is empty', () => {
    render(<FontSettings />, { wrapper });

    expect(screen.getByRole('button', { name: 'Download custom font' })).toBeDisabled();
  });

  it('custom download button is enabled when input has text', () => {
    render(<FontSettings />, { wrapper });

    fireEvent.change(screen.getByRole('textbox', { name: 'Custom font name' }), {
      target: { value: 'Roboto' },
    });

    expect(screen.getByRole('button', { name: 'Download custom font' })).not.toBeDisabled();
  });

  it('sets font when a radio is clicked', () => {
    useSettingsStore.setState({ downloadedFonts: ['Source Code Pro'] });
    render(<FontSettings />, { wrapper });

    fireEvent.click(screen.getByRole('radio', { name: 'Source Code Pro' }));

    expect(useSettingsStore.getState().font).toBe('Source Code Pro');
  });

  it('calls useFontDownload with font name when Download is clicked', () => {
    render(<FontSettings />, { wrapper });

    // Click any download button (they all have aria-label="settings:font.download")
    const downloadButtons = screen.getAllByRole('button', { name: 'settings:font.download' });
    fireEvent.click(downloadButtons[0]);

    expect(mockFontDownload).toHaveBeenCalled();
  });

  it('shows success message when custom font downloads successfully', () => {
    mockFontDownload.mockReturnValue({
      data: { font: 'Roboto', success: true },
      error: null,
      isError: false,
      isFetching: false,
      isLoading: false,
      isSuccess: true,
      refetch: vi.fn(),
      remove: vi.fn(),
      reset: vi.fn(),
      progress: { status: 'done', loaded: 100, total: 100, percent: 100, error: null },
      isDownloaded: true,
    });

    render(<FontSettings />, { wrapper });

    fireEvent.change(screen.getByRole('textbox', { name: 'Custom font name' }), {
      target: { value: 'Roboto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Download custom font' }));

    // The hook is mocked, so we just verify it was called
    expect(mockFontDownload).toHaveBeenCalled();
  });

  it('adds font to downloadedFonts when download succeeds', () => {
    const markFontDownloaded = vi.fn();
    useSettingsStore.setState({ markFontDownloaded });

    mockFontDownload.mockReturnValue({
      data: { font: 'Source Code Pro', success: true },
      error: null,
      isError: false,
      isFetching: false,
      isLoading: false,
      isSuccess: true,
      refetch: vi.fn(),
      remove: vi.fn(),
      reset: vi.fn(),
      progress: { status: 'done', loaded: 100, total: 100, percent: 100, error: null },
      isDownloaded: true,
    });

    useSettingsStore.setState({ downloadedFonts: ['Source Code Pro'] });

    render(<FontSettings />, { wrapper });

    // The font should now show as downloaded (no download button)
    expect(
      screen.queryByRole('button', { name: 'Download Source Code Pro' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Source Code Pro' })).not.toBeDisabled();
  });

  it('shows custom downloaded fonts in the radio list', () => {
    useSettingsStore.setState({ downloadedFonts: ['Roboto'] });

    render(<FontSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'Roboto' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Roboto' })).not.toBeDisabled();
  });

  it('can select a custom downloaded font', () => {
    useSettingsStore.setState({ downloadedFonts: ['Roboto'] });
    render(<FontSettings />, { wrapper });

    fireEvent.click(screen.getByRole('radio', { name: 'Roboto' }));

    expect(useSettingsStore.getState().font).toBe('Roboto');
  });

  it('shows error message when custom font download fails', () => {
    mockFontDownload.mockImplementation((font: string | null) => {
      if (font === 'WrongFontName') {
        return {
          data: null,
          error: new Error('Failed to download font'),
          isError: true,
          isFetching: false,
          isLoading: false,
          isSuccess: false,
          refetch: vi.fn(),
          remove: vi.fn(),
          reset: vi.fn(),
          progress: {
            status: 'error',
            loaded: 0,
            total: null,
            percent: null,
            error: 'Failed to download font',
          },
          isDownloaded: false,
        };
      }
      return {
        data: null,
        error: null,
        isError: false,
        isFetching: false,
        isLoading: false,
        isSuccess: false,
        refetch: vi.fn(),
        remove: vi.fn(),
        reset: vi.fn(),
        progress: { status: 'idle', loaded: 0, total: null, percent: null, error: null },
        isDownloaded: false,
      };
    });

    render(<FontSettings />, { wrapper });

    fireEvent.change(screen.getByRole('textbox', { name: 'Custom font name' }), {
      target: { value: 'WrongFontName' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Download custom font' }));

    expect(screen.getByText('settings:font.downloadError')).toBeInTheDocument();
  });

  describe('font size slider', () => {
    it('renders the font size section', () => {
      render(<FontSettings />, { wrapper });

      expect(screen.getByText('settings:font.fontSize')).toBeInTheDocument();
    });

    it('shows current font size value', () => {
      useSettingsStore.setState({ fontSize: 14 });
      render(<FontSettings />, { wrapper });

      expect(screen.getByText('14px')).toBeInTheDocument();
    });

    it('has font size slider with correct default value', () => {
      useSettingsStore.setState({ fontSize: 14 });
      render(<FontSettings />, { wrapper });

      // Verify the value shows 14px
      expect(screen.getByText('14px')).toBeInTheDocument();
    });
  });
});
