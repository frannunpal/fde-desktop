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

// Window-dependent mocks - run after jsdom environment is ready
if (typeof window !== 'undefined') {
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
}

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
  const mockI18n = {
    t: (key: string) => key,
    use: () => mockI18n,
    init: () => mockI18n,
    changeLanguage: vi.fn(),
    language: 'en',
  };
  return { default: mockI18n };
});

// Mock HTMLCanvasElement.getContext for canvas-related tests
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(HTMLCanvasElement.prototype as any).getContext = function (
  contextId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _options?: any,
): RenderingContext | null {
  if (contextId === '2d') {
    return {
      fillRect: () => {},
      clearRect: () => {},
      getImageData: () => ({ data: new Uint8ClampedArray(4) }),
      putImageData: () => {},
      createImageData: () => ({ data: new Uint8ClampedArray(4) }),
      setTransform: () => {},
      resetTransform: () => {},
      save: () => {},
      restore: () => {},
      scale: () => {},
      rotate: () => {},
      translate: () => {},
      transform: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      stroke: () => {},
      fill: () => {},
      arc: () => {},
      rect: () => {},
      clip: () => {},
      measureText: () => ({ width: 0 }),
      fillText: () => {},
      strokeText: () => {},
      drawImage: () => {},
      createRadialGradient: () => ({
        addColorStop: () => {},
      }),
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'low',
    } as unknown as CanvasRenderingContext2D;
  }
  if (contextId === 'webgl' || contextId === 'webgl2' || contextId === 'experimental-webgl') {
    return {
      getParameter: () => null,
      getExtension: () => null,
      createShader: () => null,
      shaderSource: () => {},
      compileShader: () => {},
      getShaderParameter: () => true,
      createProgram: () => null,
      attachShader: () => {},
      linkProgram: () => {},
      getProgramParameter: () => true,
      useProgram: () => {},
      getAttribLocation: () => 0,
      getUniformLocation: () => null,
      enableVertexAttribArray: () => {},
      vertexAttribPointer: () => {},
      createBuffer: () => null,
      bindBuffer: () => {},
      bufferData: () => {},
      drawArrays: () => {},
      viewport: () => {},
      clearColor: () => {},
      clear: () => {},
    } as unknown as WebGLRenderingContext;
  }
  return null;
};

HTMLCanvasElement.prototype.toDataURL = function (_type?: string, _quality?: unknown): string {
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
};

afterEach(async () => {
  cleanup();
  await new Promise(resolve => setTimeout(resolve, 0));
});
