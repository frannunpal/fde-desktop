// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { default: LanguageSelector } = await import('./LanguageSelector');

describe('LanguageSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render with the current language flag (English)', () => {
    useSettingsStore.setState({ language: 'en' });

    render(<LanguageSelector />, { wrapper });

    expect(screen.getByTestId('flag-en')).toBeInTheDocument();
  });

  it('should show Spanish flag when language is es', () => {
    useSettingsStore.setState({ language: 'es' });

    render(<LanguageSelector />, { wrapper });

    expect(screen.getByTestId('flag-es')).toBeInTheDocument();
  });

  it('should open popover when clicked', async () => {
    useSettingsStore.setState({ language: 'en' });

    render(<LanguageSelector />, { wrapper });
    const button = screen.getByLabelText('settings:language.selectPlaceholder');
    fireEvent.click(button);

    await waitFor(() => {
      const englishButtons = screen.getAllByLabelText('English');
      const spanishButtons = screen.getAllByLabelText('Español');
      expect(englishButtons.length).toBeGreaterThan(0);
      expect(spanishButtons.length).toBeGreaterThan(0);
    });
  });

  it('should change language when option is clicked', async () => {
    useSettingsStore.setState({ language: 'en' });

    render(<LanguageSelector />, { wrapper });
    fireEvent.click(screen.getByLabelText('settings:language.selectPlaceholder'));

    await waitFor(() => {
      expect(screen.getByTestId('flag-es')).toBeInTheDocument();
    });

    const spanishButtons = screen.getAllByLabelText('Español');
    const spanishButton = spanishButtons.find(el => el.tagName === 'BUTTON');
    fireEvent.click(spanishButton!);

    await waitFor(() => {
      expect(useSettingsStore.getState().language).toBe('es');
    });
  });

  it('should mark selected language with aria-pressed', async () => {
    useSettingsStore.setState({ language: 'en' });

    render(<LanguageSelector />, { wrapper });
    fireEvent.click(screen.getByLabelText('settings:language.selectPlaceholder'));

    await waitFor(() => {
      const englishButtons = screen.getAllByLabelText('English');
      const spanishButtons = screen.getAllByLabelText('Español');
      const englishButton = englishButtons.find(el => el.tagName === 'BUTTON');
      const spanishButton = spanishButtons.find(el => el.tagName === 'BUTTON');

      expect(englishButton).toHaveAttribute('aria-pressed', 'true');
      expect(spanishButton).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
