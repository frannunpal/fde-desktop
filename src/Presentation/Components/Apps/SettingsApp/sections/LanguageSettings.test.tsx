// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { default: LanguageSettings } = await import('./LanguageSettings');

describe('LanguageSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSettingsStore.setState({ language: 'en' });
  });

  it('should render the title and description', () => {
    // Act
    render(<LanguageSettings />, { wrapper });

    // Assert
    expect(screen.getByText('settings:language.title')).toBeInTheDocument();
    expect(screen.getByText('settings:language.description')).toBeInTheDocument();
  });

  it('should render both language options', () => {
    // Act
    render(<LanguageSettings />, { wrapper });

    // Assert
    expect(screen.getByLabelText('English')).toBeInTheDocument();
    expect(screen.getByLabelText('Español')).toBeInTheDocument();
  });

  it('should highlight the selected language', () => {
    // Arrange
    useSettingsStore.setState({ language: 'es' });

    // Act
    render(<LanguageSettings />, { wrapper });

    // Assert
    expect(screen.getByLabelText('Español')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('English')).toHaveAttribute('aria-pressed', 'false');
  });

  it('should change language when clicking an option', () => {
    // Act
    render(<LanguageSettings />, { wrapper });
    fireEvent.click(screen.getByLabelText('Español'));

    // Assert
    expect(useSettingsStore.getState().language).toBe('es');
  });
});
