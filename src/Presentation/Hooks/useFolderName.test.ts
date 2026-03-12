import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useFolderName } from './useFolderName';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => {
      const translations: Record<string, string> = {
        'folders.socialLinks': 'Social Links',
        'folders.office': 'Office and media',
        'folders.programming': 'Programming',
        'folders.games': 'Games',
      };
      return translations[key] ?? fallback ?? key;
    },
  }),
}));

describe('useFolderName', () => {
  it('should return translated name for predefined social links folder', () => {
    const folder = {
      id: 'launcher-folder-social-links',
      name: 'Social Links',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Social Links');
  });

  it('should return translated name for predefined games folder', () => {
    const folder = {
      id: 'launcher-folder-games',
      name: 'Games',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Games');
  });

  it('should return translated name for predefined office folder', () => {
    const folder = {
      id: 'launcher-folder-office',
      name: 'Office and media',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Office and media');
  });

  it('should return folder name for custom folder', () => {
    const folder = {
      id: 'custom-folder-123',
      name: 'My Custom Folder',
      isPredefined: false,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('My Custom Folder');
  });

  it('should return folder name as fallback for unknown predefined folder', () => {
    const folder = {
      id: 'launcher-folder-unknown',
      name: 'Unknown Folder',
      isPredefined: true,
    };

    const { result } = renderHook(() => useFolderName(folder));

    expect(result.current).toBe('Unknown Folder');
  });
});
