/**
 * Test setup for cities package
 *
 * Configures mocks and environment for Vitest tests.
 */

import { beforeEach } from 'vitest';
import { createLocalStorageMock } from './__mocks__/localStorage.mock';

// Setup localStorage mock BEFORE any imports that might use it
const localStorageMock = createLocalStorageMock();

if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    writable: true,
    configurable: true,
  });
}

// Mock matchMedia for Mantine components
if (typeof globalThis.window !== 'undefined' && typeof window.matchMedia === 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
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
    writable: true,
    configurable: true,
  });
}

if (typeof globalThis.navigator === 'undefined') {
  Object.defineProperty(globalThis, 'navigator', {
    value: {
      language: 'en-US',
      userAgent: 'Mozilla/5.0 (Test Environment) jsdom',
    },
    writable: true,
    configurable: true,
  });
}

// ResizeObserver mock
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Canvas 2D context mock
const createCanvas2DContextMock = (canvas: HTMLCanvasElement): CanvasRenderingContext2D =>
  ({
    canvas,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left' as CanvasTextAlign,
    textBaseline: 'top' as CanvasTextBaseline,
    clearRect() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
    fillText() {},
    strokeText() {},
    drawImage() {},
    createLinearGradient() {
      return {} as CanvasGradient;
    },
    createRadialGradient() {
      return {} as CanvasGradient;
    },
    createPattern() {
      return null;
    },
    getImageData() {
      return { data: new Uint8ClampedArray(0), width: 0, height: 0 } as ImageData;
    },
    putImageData() {},
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
    transform() {},
    setTransform() {},
    resetTransform() {},
    globalCompositeOperation: 'source-over',
    imageSmoothingEnabled: true,
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    measureText(text: string) {
      return { width: text.length * 8 };
    },
    clip() {},
    isPointInPath() {
      return false;
    },
    isPointInStroke() {
      return false;
    },
    rect(x: number, y: number, w: number, h: number) {
      (this as CanvasRenderingContext2D).fillRect(x, y, w, h);
    },
  }) as CanvasRenderingContext2D;

if (
  typeof HTMLCanvasElement !== 'undefined' &&
  !HTMLCanvasElement.prototype.getContext.toString().includes('2d')
) {
  HTMLCanvasElement.prototype.getContext = function (
    contextType: string,
  ): CanvasRenderingContext2D | null {
    if (contextType === '2d') {
      return createCanvas2DContextMock(this);
    }
    return null;
  };
}

beforeEach(() => {
  localStorageMock.clear();
});
