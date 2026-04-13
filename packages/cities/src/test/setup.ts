import { beforeEach, vi } from 'vitest';
import { createLocalStorageMock } from './__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

// Mock matchMedia for Mantine components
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
});

Object.defineProperty(globalThis, 'navigator', {
  value: {
    language: 'en-US',
    userAgent: 'Mozilla/5.0 (Test Environment) jsdom',
  },
  writable: true,
});

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const createCanvas2DContextMock = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => ({
  canvas,
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  globalAlpha: 1,
  font: '',
  textAlign: 'left',
  textBaseline: 'top',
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
});

if (typeof HTMLCanvasElement !== 'undefined') {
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
  vi.clearAllMocks();
});
