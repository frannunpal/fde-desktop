/**
 * Canvas Mock Utilities for Vitest/jsdom Testing
 *
 * Provides utilities for creating HTMLCanvasElement instances with working
 * 2D rendering contexts in jsdom environments. jsdom's canvas support is
 * limited — getContext('2d') returns null unless the canvas is properly
 * configured or intercepted.
 *
 * Usage:
 *   import { createCanvasElement, createMockContext2D } from './canvasMockUtils';
 *   const { canvas, ctx } = createCanvasElement(800, 600);
 */

import { vi } from 'vitest';

/**
 * Creates a canvas element with a working 2D context.
 * In jsdom, HTMLCanvasElement.getContext('2d') returns null because jsdom
 * doesn't fully implement the Canvas 2D API. Patches the canvas prototype
 * to return a proper mock context.
 *
 * @param width - Canvas width in pixels (default: 800)
 * @param height - Canvas height in pixels (default: 600)
 * @returns Object with canvas element and 2D context
 */
export function createCanvasElement(
  width = 800,
  height = 600,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  // jsdom doesn't implement CanvasRenderingContext2D, so we need to
  // intercept getContext before it returns null
  const mockCtx = createMockContext2D(width, height);

  // Patch getContext on this specific canvas instance
  vi.spyOn(canvas, 'getContext').mockReturnValue(
    mockCtx as unknown as CanvasRenderingContext2D | null,
  );

  return { canvas, ctx: mockCtx };
}

/**
 * Creates a mock CanvasRenderingContext2D with all commonly used methods.
 * Tracks state (fillStyle, strokeStyle, lineWidth, etc.) so assertions work.
 */
export function createMockContext2D(
  width = 800,
  height = 600,
): CanvasRenderingContext2D & Record<string, unknown> {
  const state = {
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
    textAlign: 'start',
    textBaseline: 'alphabetic',
    font: '10px sans-serif',
    imageSmoothingEnabled: true,
  };

  const ctx = {
    canvas: { width, height, style: { width: '', height: '' } } as unknown as HTMLCanvasElement,

    // State getters/setters
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(v) {
      state.fillStyle = v;
    },
    get strokeStyle() {
      return state.strokeStyle;
    },
    set strokeStyle(v) {
      state.strokeStyle = v;
    },
    get lineWidth() {
      return state.lineWidth;
    },
    set lineWidth(v) {
      state.lineWidth = v;
    },
    get lineCap() {
      return state.lineCap;
    },
    set lineCap(v) {
      state.lineCap = v;
    },
    get lineJoin() {
      return state.lineJoin;
    },
    set lineJoin(v) {
      state.lineJoin = v;
    },
    get miterLimit() {
      return state.miterLimit;
    },
    set miterLimit(v) {
      state.miterLimit = v;
    },
    get globalAlpha() {
      return state.globalAlpha;
    },
    set globalAlpha(v) {
      state.globalAlpha = v;
    },
    get globalCompositeOperation() {
      return state.globalCompositeOperation;
    },
    set globalCompositeOperation(v) {
      state.globalCompositeOperation = v;
    },
    get shadowColor() {
      return state.shadowColor;
    },
    set shadowColor(v) {
      state.shadowColor = v;
    },
    get shadowBlur() {
      return state.shadowBlur;
    },
    set shadowBlur(v) {
      state.shadowBlur = v;
    },
    get shadowOffsetX() {
      return state.shadowOffsetX;
    },
    set shadowOffsetX(v) {
      state.shadowOffsetX = v;
    },
    get shadowOffsetY() {
      return state.shadowOffsetY;
    },
    set shadowOffsetY(v) {
      state.shadowOffsetY = v;
    },
    get textAlign() {
      return state.textAlign;
    },
    set textAlign(v) {
      state.textAlign = v;
    },
    get textBaseline() {
      return state.textBaseline;
    },
    set textBaseline(v) {
      state.textBaseline = v;
    },
    get font() {
      return state.font;
    },
    set font(v) {
      state.font = v;
    },
    get imageSmoothingEnabled() {
      return state.imageSmoothingEnabled;
    },
    set imageSmoothingEnabled(v) {
      state.imageSmoothingEnabled = v;
    },

    // Path methods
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

    // Drawing methods
    fill: vi.fn(),
    stroke: vi.fn(),
    drawFocusIfNeeded: vi.fn(),
    clip: vi.fn(),
    isPointInPath: vi.fn(() => false),
    isPointInStroke: vi.fn(() => false),

    // Fill/stroke methods
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    clearRect: vi.fn(),

    // Text methods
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

    // Image methods
    drawImage: vi.fn(),

    // Transform methods
    scale: vi.fn(),
    rotate: vi.fn(),
    translate: vi.fn(),
    transform: vi.fn(),
    setTransform: vi.fn(),
    resetTransform: vi.fn(),
    getTransform: vi.fn(() => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })),

    // Gradient methods
    createLinearGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
    createRadialGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
    createConicGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),

    // Pattern methods
    createPattern: vi.fn(() => null),

    // ImageData methods
    createImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(0),
    })),
    getImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(0),
      width: 0,
      height: 0,
    })),
    putImageData: vi.fn(),

    // Pixel manipulation
    getContextAttributes: vi.fn(() => null),
    contextType: '',

    // Save/restore
    save: vi.fn(),
    restore: vi.fn(),

    // Filter
    filter: 'none',
  };

  return ctx as unknown as CanvasRenderingContext2D & Record<string, unknown>;
}

/**
 * Patches the global HTMLCanvasElement.prototype.getContext to return
 * a proper mock 2D context for all canvases. Use this in beforeAll().
 *
 * WARNING: This patches ALL canvases globally. Use createCanvasElement()
 * for isolated per-test canvas creation instead.
 *
 * @param width - Canvas width (default: 800)
 * @param height - Canvas height (default: 600)
 * @returns Cleanup function to restore original behavior
 */
export function patchCanvasGetContext(width = 800, height = 600): () => void {
  const proto = HTMLCanvasElement.prototype;
  const originalGetContext = proto.getContext as (
    type: string,
    options?: CanvasRenderingContext2DSettings,
  ) => CanvasRenderingContext2D | null;

  const mockCtx = createMockContext2D(width, height);

  vi.spyOn(proto, 'getContext').mockImplementation((type: string) => {
    if (type === '2d') {
      return mockCtx as unknown as CanvasRenderingContext2D | null;
    }
    return originalGetContext.call(proto, type);
  });

  return () => {
    (proto.getContext as ReturnType<typeof vi.spyOn>).mockRestore();
  };
}

/**
 * Only the function-typed (callable) keys of CanvasRenderingContext2D.
 * Excludes properties like `filter` so the cast satisfies vi.spyOn's
 * generic constraint (M extends Methods<Required<T>>).
 */

type CanvasMethodName = keyof {
  [
    K in keyof CanvasRenderingContext2D as CanvasRenderingContext2D[K] extends (
      ...args: any[]
    ) => any
      ? K
      : never
  ]: CanvasRenderingContext2D[K];
};

/**
 * Helper to create a mock 2D context and spy on specific methods.
 * Useful when you need to verify a method was called with specific args.
 *
 * @param methodNames - Array of method names to spy on
 * @returns Tuple of [context, spies map]
 */
export function createTrackedContext2D(
  methodNames: string[],
): [CanvasRenderingContext2D, Record<string, ReturnType<typeof vi.fn>>] {
  const ctx = createMockContext2D();
  const spies: Record<string, ReturnType<typeof vi.fn>> = {};

  for (const name of methodNames) {
    if (name in ctx) {
      spies[name] = vi.spyOn(ctx, name as CanvasMethodName);
    }
  }

  return [ctx as unknown as CanvasRenderingContext2D, spies];
}
