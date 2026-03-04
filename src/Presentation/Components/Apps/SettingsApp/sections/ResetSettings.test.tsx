// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import ResetSettings from './ResetSettings';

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

  it('should clear localStorage and reload when "Yes, burn everything!" is clicked', () => {
    const localStorageClearSpy = vi.spyOn(Storage.prototype, 'clear');

    render(<ResetSettings />, { wrapper });

    const resetButton = screen.getByRole('button', { name: /reset app to defaults/i });
    fireEvent.click(resetButton);

    const confirmButton = screen.getByRole('button', { name: /yes, burn everything/i });
    fireEvent.click(confirmButton);

    expect(localStorageClearSpy).toHaveBeenCalledTimes(1);
    expect(reloadMock).toHaveBeenCalledTimes(1);

    localStorageClearSpy.mockRestore();
  });
});
