import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const mockChangeLanguage = vi.fn();
const mockSetLanguage = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      changeLanguage: mockChangeLanguage,
      language: 'en',
    },
  }),
}));

vi.mock('@presentation/Store/settingsStore', () => ({
  useSettingsStore: vi.fn(selector => {
    const state = {
      language: 'en',
      setLanguage: mockSetLanguage,
    };
    return selector(state);
  }),
}));

describe('useI18n', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return translation function', async () => {
    const { useI18n } = await import('./useI18n');
    const { result } = renderHook(() => useI18n());
    expect(typeof result.current.t).toBe('function');
  });

  it('should return current language', async () => {
    const { useI18n } = await import('./useI18n');
    const { result } = renderHook(() => useI18n());
    expect(result.current.language).toBe('en');
  });

  it('should return changeLanguage function', async () => {
    const { useI18n } = await import('./useI18n');
    const { result } = renderHook(() => useI18n());
    expect(typeof result.current.changeLanguage).toBe('function');
  });

  it('should call i18n.changeLanguage and setLanguage when changeLanguage is called', async () => {
    const { useI18n } = await import('./useI18n');
    const { result } = renderHook(() => useI18n());

    act(() => {
      result.current.changeLanguage('es');
    });

    expect(mockChangeLanguage).toHaveBeenCalledWith('es');
    expect(mockSetLanguage).toHaveBeenCalledWith('es');
  });
});
