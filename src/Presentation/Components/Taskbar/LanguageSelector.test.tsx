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

  it('should render with the current language flag', () => {
    // Arrange
    useSettingsStore.setState({ language: 'en' });

    // Act
    render(<LanguageSelector />, { wrapper });

    // Assert
    expect(screen.getByLabelText('settings:language.selectPlaceholder')).toHaveTextContent('🇬🇧');
  });

  it('should show Spanish flag when language is es', () => {
    // Arrange
    useSettingsStore.setState({ language: 'es' });

    // Act
    render(<LanguageSelector />, { wrapper });

    // Assert
    expect(screen.getByLabelText('settings:language.selectPlaceholder')).toHaveTextContent('🇪🇸');
  });

  it('should open popover when clicked', async () => {
    // Arrange
    useSettingsStore.setState({ language: 'en' });

    // Act
    render(<LanguageSelector />, { wrapper });
    fireEvent.click(screen.getByLabelText('settings:language.selectPlaceholder'));

    // Assert
    await waitFor(() => {
      expect(screen.getByLabelText('English')).toBeInTheDocument();
      expect(screen.getByLabelText('Español')).toBeInTheDocument();
    });
  });

  it('should change language when option is clicked', async () => {
    // Arrange
    useSettingsStore.setState({ language: 'en' });

    // Act
    render(<LanguageSelector />, { wrapper });
    fireEvent.click(screen.getByLabelText('settings:language.selectPlaceholder'));

    await waitFor(() => {
      expect(screen.getByLabelText('Español')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Español'));

    // Assert
    await waitFor(() => {
      expect(useSettingsStore.getState().language).toBe('es');
    });
  });

  it('should mark selected language with aria-pressed', async () => {
    // Arrange
    useSettingsStore.setState({ language: 'en' });

    // Act
    render(<LanguageSelector />, { wrapper });
    fireEvent.click(screen.getByLabelText('settings:language.selectPlaceholder'));

    // Assert
    await waitFor(() => {
      expect(screen.getByLabelText('English')).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByLabelText('Español')).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
