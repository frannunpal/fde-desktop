import 'fake-indexeddb/auto';
import '@testing-library/jest-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import './react-icons.mock';
import { createLocalStorageMock } from './localStorage.mock';

const localStorageMock = createLocalStorageMock();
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
  localStorageMock.clear();
  vi.clearAllMocks();
});

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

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

  // Patch HTMLCanvasElement.prototype.getContext so jsdom returns a working
  // mock instead of throwing "Not implemented: HTMLCanvasElement's getContext()"
  if (typeof HTMLCanvasElement !== 'undefined' && HTMLCanvasElement.prototype) {
    const canvasState = {
      fillStyle: '#000000',
      strokeStyle: '#000000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      miterLimit: 10,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      shadowColor: 'rgba(0, 0, 0, 0)',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      textAlign: 'start' as CanvasTextAlign,
      textBaseline: 'alphabetic' as CanvasTextBaseline,
      font: '10px sans-serif',
      imageSmoothingEnabled: true,
    };

    const mockCtx = {
      canvas: { width: 800, height: 600, style: {} } as unknown as HTMLCanvasElement,
      get fillStyle() {
        return canvasState.fillStyle;
      },
      set fillStyle(v) {
        canvasState.fillStyle = v as string;
      },
      get strokeStyle() {
        return canvasState.strokeStyle;
      },
      set strokeStyle(v) {
        canvasState.strokeStyle = v as string;
      },
      get lineWidth() {
        return canvasState.lineWidth;
      },
      set lineWidth(v) {
        canvasState.lineWidth = v;
      },
      get lineCap() {
        return canvasState.lineCap;
      },
      set lineCap(v) {
        canvasState.lineCap = v;
      },
      get lineJoin() {
        return canvasState.lineJoin;
      },
      set lineJoin(v) {
        canvasState.lineJoin = v;
      },
      get miterLimit() {
        return canvasState.miterLimit;
      },
      set miterLimit(v) {
        canvasState.miterLimit = v;
      },
      get globalAlpha() {
        return canvasState.globalAlpha;
      },
      set globalAlpha(v) {
        canvasState.globalAlpha = v;
      },
      get globalCompositeOperation() {
        return canvasState.globalCompositeOperation;
      },
      set globalCompositeOperation(v) {
        canvasState.globalCompositeOperation = v;
      },
      get shadowColor() {
        return canvasState.shadowColor;
      },
      set shadowColor(v) {
        canvasState.shadowColor = v;
      },
      get shadowBlur() {
        return canvasState.shadowBlur;
      },
      set shadowBlur(v) {
        canvasState.shadowBlur = v;
      },
      get shadowOffsetX() {
        return canvasState.shadowOffsetX;
      },
      set shadowOffsetX(v) {
        canvasState.shadowOffsetX = v;
      },
      get shadowOffsetY() {
        return canvasState.shadowOffsetY;
      },
      set shadowOffsetY(v) {
        canvasState.shadowOffsetY = v;
      },
      get textAlign() {
        return canvasState.textAlign;
      },
      set textAlign(v) {
        canvasState.textAlign = v;
      },
      get textBaseline() {
        return canvasState.textBaseline;
      },
      set textBaseline(v) {
        canvasState.textBaseline = v;
      },
      get font() {
        return canvasState.font;
      },
      set font(v) {
        canvasState.font = v;
      },
      get imageSmoothingEnabled() {
        return canvasState.imageSmoothingEnabled;
      },
      set imageSmoothingEnabled(v) {
        canvasState.imageSmoothingEnabled = v;
      },
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      arcTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      rect: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      drawFocusIfNeeded: vi.fn(),
      clip: vi.fn(),
      isPointInPath: vi.fn(() => false),
      isPointInStroke: vi.fn(() => false),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      clearRect: vi.fn(),
      fillText: vi.fn(),
      strokeText: vi.fn(),
      measureText: vi.fn(() => ({
        width: 0,
        actualBoundingBoxAscent: 0,
        actualBoundingBoxDescent: 0,
        fontBoundingBoxAscent: 0,
        fontBoundingBoxDescent: 0,
        alphabeticBaseline: 0,
        emHeightAscent: 0,
        emHeightDescent: 0,
        hangingBaseline: 0,
        ideographicBaseline: 0,
      })),
      drawImage: vi.fn(),
      scale: vi.fn(),
      rotate: vi.fn(),
      translate: vi.fn(),
      transform: vi.fn(),
      setTransform: vi.fn(),
      resetTransform: vi.fn(),
      getTransform: vi.fn(() => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createConicGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createPattern: vi.fn(() => null),
      createImageData: vi.fn(() => ({ data: new Uint8ClampedArray(0) })),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(0), width: 0, height: 0 })),
      putImageData: vi.fn(),
      getContextAttributes: vi.fn(() => null),
      contextType: '',
      save: vi.fn(),
      restore: vi.fn(),
      filter: 'none',
    } as unknown as CanvasRenderingContext2D;

    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string) {
      if (type === '2d') return mockCtx;
      return originalGetContext.call(this, type);
    } as typeof HTMLCanvasElement.prototype.getContext;
  }
}

// Mock createNoise for jsdom environment where Canvas API is not available
vi.mock('../../utils/createNoise', () => ({
  createNoiseDataUrl: () =>
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
}));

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
    use: vi.fn(() => mockI18n),
    init: vi.fn(() => mockI18n),
    changeLanguage: vi.fn(),
    language: 'en',
  };
  return { default: mockI18n };
});

afterEach(async () => {
  cleanup();
  await new Promise(resolve => setTimeout(resolve, 0));
});
