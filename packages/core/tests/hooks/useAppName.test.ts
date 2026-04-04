// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createI18nMock } from '../../src/test/__mocks__/i18n.mock';

const i18nMock = createI18nMock('apps', 'en');

vi.mock('react-i18next', () => ({
  useTranslation: () => i18nMock,
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

describe.skip('useAppName', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns translated name for known appId', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName('settings'));
    expect(result.current).toBe('Settings');
  });

  it('returns translated name for notepad', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName('notepad'));
    expect(result.current).toBe('Notepad');
  });

  it('returns appId when translation key is unknown', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName('unknown-app'));
    expect(result.current).toBe('unknown-app');
  });

  it('returns empty string for undefined appId', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName(undefined));
    expect(result.current).toBe('');
  });

  it('returns translated name for uploader', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName('uploader'));
    expect(result.current).toBe('Uploader');
  });

  it('returns translated name for device-info', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName('device-info'));
    expect(result.current).toBe('Device Info');
  });

  it('returns translated name for code-server', async () => {
    const { useAppName } = await import('../../src/hooks/useAppName');
    const { result } = renderHook(() => useAppName('code-server'));
    expect(result.current).toBe('VS Code');
  });
});
