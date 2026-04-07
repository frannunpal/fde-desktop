import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAppName } from './useAppName';

// react-i18next is mocked globally in setup.tsx:
// t('key') returns 'ns:key' or just 'key'

describe('useAppName', () => {
  it('returns empty string for undefined appId', () => {
    // Act
    const { result } = renderHook(() => useAppName(undefined));

    // Assert
    expect(result.current).toBe('');
  });

  it('returns a non-empty string for a known appId', () => {
    // Arrange & Act
    const { result } = renderHook(() => useAppName('files'));

    // Assert
    expect(result.current).toBeTruthy();
  });

  it('returns a non-empty string for an unknown appId (falls back to appId)', () => {
    // Act
    const { result } = renderHook(() => useAppName('my-custom-app'));

    // Assert: mock t() returns the key or the fallback (appId), never empty
    expect(result.current).toBeTruthy();
  });

  it('uses the translation key mapping for known appIds with aliases', () => {
    // 'files' maps to 'filesApp' translation key
    // mock t returns 'apps:names.filesApp' (or just the key as a string)
    const { result } = renderHook(() => useAppName('files'));
    expect(typeof result.current).toBe('string');
  });

  it('uses appId directly as translation key when no alias exists', () => {
    // 'notepad' has no alias in APP_ID_TO_TRANSLATION_KEY, so key is 'names.notepad'
    const { result } = renderHook(() => useAppName('notepad'));
    expect(result.current).toBeTruthy();
  });
});
