// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

vi.stubGlobal('localStorage', createLocalStorageMock());

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { default: LanguageSettings } = await import('./LanguageSettings');

describe('LanguageSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSettingsStore.setState({ language: 'en' });
  });

  it('should render the title and description', () => {
    render(<LanguageSettings />, { wrapper });

    expect(screen.getByText('settings:language.title')).toBeInTheDocument();
    expect(screen.getByText('settings:language.description')).toBeInTheDocument();
  });

  it('should render both language options', () => {
    render(<LanguageSettings />, { wrapper });

    expect(screen.getByTestId('flag-en')).toBeInTheDocument();
    expect(screen.getByTestId('flag-es')).toBeInTheDocument();
  });

  it('should highlight the selected language', () => {
    useSettingsStore.setState({ language: 'es' });

    render(<LanguageSettings />, { wrapper });

    const spanishButtons = screen.getAllByLabelText('Español');
    const spanishButton = spanishButtons.find(el => el.tagName === 'BUTTON');
    expect(spanishButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('should change language when clicking an option', () => {
    render(<LanguageSettings />, { wrapper });
    const spanishButtons = screen.getAllByLabelText('Español');
    const spanishButton = spanishButtons.find(el => el.tagName === 'BUTTON');
    fireEvent.click(spanishButton!);

    expect(useSettingsStore.getState().language).toBe('es');
  });
});
