import 'fake-indexeddb/auto';
import '@testing-library/jest-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import './__mocks__/react-icons.mock';

const localStorageMock = {
  getItem: (_key: string) => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
  get length() {
    return 0;
  },
  key: () => null,
};
Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });

Object.defineProperty(globalThis, 'navigator', {
  value: {
    language: 'en-US',
    userAgent: 'Mozilla/5.0 (Test Environment) jsdom',
  },
  writable: true,
});

vi.spyOn(console, 'log').mockImplementation(() => {});

beforeEach(() => {
  vi.clearAllMocks();
});

global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

vi.mock('react-i18next', () => ({
  useTranslation: (defaultNs?: string) => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (options?.defaultValue) return options.defaultValue as string;

      const ns = (options?.ns as string | undefined) ?? defaultNs;
      let result = key;

      if (ns && !result.includes(':')) {
        result = `${ns}:${result}`;
      }

      if (options) {
        Object.entries(options).forEach(([k, v]) => {
          if (k !== 'ns' && k !== 'defaultValue') {
            result = result.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), String(v));
          }
        });
      }
      return result;
    },
    i18n: {
      changeLanguage: vi.fn(),
      language: 'en',
    },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: {
    type: '3rdParty',
    init: vi.fn(),
  },
}));

vi.mock('i18next', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mockI18n: any = {
    t: (key: string) => key,
    use: () => mockI18n,
    init: () => mockI18n,
    changeLanguage: vi.fn(),
    language: 'en',
  };
  return { default: mockI18n };
});

afterEach(async () => {
  cleanup();
  await new Promise(resolve => setTimeout(resolve, 0));
});
