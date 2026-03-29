// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

vi.stubGlobal('localStorage', createLocalStorageMock());

const { useLanguageSync } = await import('./useLanguageSync');

const mockChangeLanguage = vi.fn();
const mockI18n = {
  changeLanguage: mockChangeLanguage,
  language: 'en',
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: mockI18n,
  }),
  initReactI18next: {
    type: '3rdParty',
    init: vi.fn(),
  },
}));

const { useSettingsStore } = await import('@presentation/Store/settingsStore');

describe('useLanguageSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockI18n.language = 'en';
  });

  it('should change i18n language when store language differs', () => {
    useSettingsStore.setState({ language: 'es' });
    mockI18n.language = 'en';

    renderHook(() => useLanguageSync());

    expect(mockChangeLanguage).toHaveBeenCalledWith('es');
  });

  it('should not change i18n language when it already matches', () => {
    useSettingsStore.setState({ language: 'en' });
    mockI18n.language = 'en';

    renderHook(() => useLanguageSync());

    expect(mockChangeLanguage).not.toHaveBeenCalled();
  });

  it('should save language to localStorage when changed', () => {
    useSettingsStore.setState({ language: 'es' });
    mockI18n.language = 'en';

    renderHook(() => useLanguageSync());

    expect(localStorage.getItem('fran-desktop:language')).toBe('es');
  });

  it('should save language to localStorage on mount if not already saved', () => {
    useSettingsStore.setState({ language: 'es' });

    renderHook(() => useLanguageSync());

    expect(localStorage.getItem('fran-desktop:language')).toBe('es');
  });
});
