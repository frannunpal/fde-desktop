// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createI18nMock } from '../../src/test/__mocks__/i18n.mock';

const i18nMock = createI18nMock('apps', 'en');

vi.mock('react-i18next', () => ({
  useTranslation: () => i18nMock,
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

describe.skip('useFolderName', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns translated name for predefined social links folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'launcher-folder-social-links',
      name: 'Social Links',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Social Links');
  });

  it('returns translated name for predefined games folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'launcher-folder-games',
      name: 'Games',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Games');
  });

  it('returns translated name for predefined office folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'launcher-folder-office',
      name: 'Office',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Office and media');
  });

  it('returns folder name for custom folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'custom-folder-123',
      name: 'My Custom Folder',
      isPredefined: false,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('My Custom Folder');
  });

  it('returns folder name as fallback for unknown predefined folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'launcher-folder-unknown',
      name: 'Unknown Folder',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Unknown Folder');
  });

  it('returns translated name for predefined custom apps folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'launcher-folder-custom-apps',
      name: 'Custom Apps',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Custom Apps');
  });

  it('returns translated name for predefined programming folder', async () => {
    const { useFolderName } = await import('../../src/hooks/useFolderName');
    const folder = {
      id: 'launcher-folder-programming',
      name: 'Programming',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Programming');
  });
});
