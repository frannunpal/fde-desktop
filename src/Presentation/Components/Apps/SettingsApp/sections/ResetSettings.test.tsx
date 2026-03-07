// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import ResetSettings from './ResetSettings';
import 'fake-indexeddb/auto';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'reset.title': 'Reset to Default',
        'reset.description': 'Reset all settings and data to their default values.',
        'reset.resetButton': '⚠️ Reset app to defaults?',
        'reset.modalTitle': 'Are you sure?',
        'reset.modalDescription': 'This will erase all your data and settings.',
        'reset.goBack': 'Please go back! 🙏',
        'reset.burnEverything': 'Yes, burn everything! 🔥',
        'reset.keepFiles': 'Yes, but keep my files',
      };
      return translations[key] || key;
    },
  }),
}));

describe('ResetSettings', () => {
  const originalLocation = window.location;
  let reloadMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload: reloadMock },
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    });
  });

  it('should render the reset button', () => {
    render(<ResetSettings />, { wrapper });

    expect(screen.getByRole('button', { name: /reset app to defaults/i })).toBeInTheDocument();
  });

  it('should open modal when reset button is clicked', () => {
    render(<ResetSettings />, { wrapper });

    const resetButton = screen.getByRole('button', { name: /reset app to defaults/i });
    fireEvent.click(resetButton);

    expect(screen.getByRole('dialog', { name: /confirm reset/i })).toBeInTheDocument();
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('should close modal when "Please go back!" is clicked', () => {
    render(<ResetSettings />, { wrapper });

    const resetButton = screen.getByRole('button', { name: /reset app to defaults/i });
    fireEvent.click(resetButton);

    const backButton = screen.getByRole('button', { name: /please go back/i });
    fireEvent.click(backButton);

    expect(screen.queryByRole('dialog', { name: /confirm reset/i })).not.toBeInTheDocument();
  });

  it('should clear localStorage and delete IndexedDB when "Yes, burn everything!" is clicked', () => {
    const localStorageClearSpy = vi.spyOn(Storage.prototype, 'clear');
    const deleteDatabaseSpy = vi.spyOn(indexedDB, 'deleteDatabase');

    render(<ResetSettings />, { wrapper });

    const resetButton = screen.getByRole('button', { name: /reset app to defaults/i });
    fireEvent.click(resetButton);

    const confirmButton = screen.getByRole('button', { name: /yes, burn everything/i });
    fireEvent.click(confirmButton);

    expect(localStorageClearSpy).toHaveBeenCalledTimes(1);
    expect(deleteDatabaseSpy).toHaveBeenCalledWith('fran-desktop-fs');
    expect(reloadMock).toHaveBeenCalledTimes(1);

    localStorageClearSpy.mockRestore();
    deleteDatabaseSpy.mockRestore();
  });

  it('should clear localStorage but NOT delete IndexedDB when "Yes, but keep my files" is clicked', () => {
    const localStorageClearSpy = vi.spyOn(Storage.prototype, 'clear');
    const deleteDatabaseSpy = vi.spyOn(indexedDB, 'deleteDatabase');

    render(<ResetSettings />, { wrapper });

    const resetButton = screen.getByRole('button', { name: /reset app to defaults/i });
    fireEvent.click(resetButton);

    const keepFilesButton = screen.getByRole('button', { name: /yes, but keep my files/i });
    fireEvent.click(keepFilesButton);

    expect(localStorageClearSpy).toHaveBeenCalledTimes(1);
    expect(deleteDatabaseSpy).not.toHaveBeenCalled();
    expect(reloadMock).toHaveBeenCalledTimes(1);

    localStorageClearSpy.mockRestore();
    deleteDatabaseSpy.mockRestore();
  });

  it('should show all three buttons in the modal', () => {
    render(<ResetSettings />, { wrapper });

    const resetButton = screen.getByRole('button', { name: /reset app to defaults/i });
    fireEvent.click(resetButton);

    expect(screen.getByRole('button', { name: /please go back/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /yes, but keep my files/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /yes, burn everything/i })).toBeInTheDocument();
  });
});
