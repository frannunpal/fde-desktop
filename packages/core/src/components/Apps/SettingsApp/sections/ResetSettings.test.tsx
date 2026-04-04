// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithMantine as wrapper } from '../../../../test/Utils/renderWithMantine';
import { createI18nMock } from '../../../../test/__mocks__/i18n.mock';
import { createLocalStorageMock } from '../../../../test/__mocks__/localStorage.mock';
import ResetSettings from './ResetSettings';
import 'fake-indexeddb/auto';

const { resetDockerWorkspaceMock } = vi.hoisted(() => ({
  resetDockerWorkspaceMock: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@shared/Utils/resetDockerWorkspace', () => ({
  resetDockerWorkspace: resetDockerWorkspaceMock,
}));
vi.stubGlobal('localStorage', createLocalStorageMock());

const i18nMock = createI18nMock('settings', 'en');

vi.mock('react-i18next', () => ({
  useTranslation: () => i18nMock,
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

describe.skip('ResetSettings', () => {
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

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('should close modal when "go back" button is clicked', () => {
    render(<ResetSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));
    fireEvent.click(screen.getByRole('button', { name: /please go back/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should clear localStorage and reload when "burn everything" is clicked', async () => {
    localStorage.setItem('test-key', 'test-value');

    render(<ResetSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes, burn everything/i }));

    await waitFor(() => {
      expect(localStorage.length).toBe(0);
      expect(reloadMock).toHaveBeenCalled();
    });
  });

  it('should clear localStorage but preserve IndexedDB when "keep files" is clicked', async () => {
    localStorage.setItem('test-key', 'test-value');

    render(<ResetSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes, but keep my files/i }));

    await waitFor(() => {
      expect(localStorage.length).toBe(0);
      expect(reloadMock).toHaveBeenCalled();
    });
  });

  it('should display warning icon in reset button', () => {
    render(<ResetSettings />, { wrapper });

    expect(screen.getByRole('button', { name: /reset app to defaults/i })).toHaveTextContent('⚠️');
  });

  it('should display fire emoji in burn everything button', () => {
    render(<ResetSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));

    expect(screen.getByRole('button', { name: /yes, burn everything/i })).toHaveTextContent('🔥');
  });

  it('should call resetDockerWorkspace when "burn everything" is clicked', async () => {
    render(<ResetSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes, burn everything/i }));

    await waitFor(() => {
      expect(resetDockerWorkspaceMock).toHaveBeenCalled();
      expect(reloadMock).toHaveBeenCalled();
    });
  });

  it('should call resetDockerWorkspace when "keep files" is clicked', async () => {
    render(<ResetSettings />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reset app to defaults/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes, but keep my files/i }));

    await waitFor(() => {
      expect(resetDockerWorkspaceMock).toHaveBeenCalled();
      expect(reloadMock).toHaveBeenCalled();
    });
  });
});
