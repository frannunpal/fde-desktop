/**
 * Test utilities for DOM mocking in Bun tests
 */

// Extend global types
declare global {
  var document: Document;
  var window: Window & typeof globalThis;
}

/**
 * Setup minimal DOM environment for canvas tests
 */
export function setupDomEnvironment(): void {
  if (typeof globalThis.document !== 'undefined') return;

  // Create minimal Document mock
  const elementFactory = {
    createElement: (tagName: string): HTMLElement => {
      if (tagName.toLowerCase() === 'canvas') {
        return createCanvasElement();
      }

      const element = {
        tagName: tagName.toUpperCase(),
        nodeName: tagName.toUpperCase(),
        nodeType: 1,
        style: createStyleProxy(),
        appendChild: () => {},
        removeChild: () => {},
        setAttribute: () => {},
        getAttribute: () => null,
      } as unknown as HTMLElement;

      return element;
    },
    createElementNS: (namespace: string, tagName: string) => elementFactory.createElement(tagName),
  };

  // Create minimal Window mock
  const windowMock = {
    devicePixelRatio: 1,
    requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 16),
    cancelAnimationFrame: clearTimeout,
    addEventListener: () => {},
    removeEventListener: () => {},
  } as unknown as Window & typeof globalThis;

  // Patch HTMLCanvasElement.prototype.getContext so jsdom's canvas implementation
  // returns our mock context instead of throwing "Not implemented"
  const proto = HTMLCanvasElement.prototype;
  const originalGetContext = proto.getContext.bind(proto);
  const sharedCtx = createMockContext2D(() => ({
    width: 800,
    height: 600,
    style: createStyleProxy(),
  }));
  proto.getContext = function (type: string) {
    if (type === '2d') return sharedCtx;
    return originalGetContext(type) as CanvasRenderingContext2D | null;
  } as typeof proto.getContext;

  // Assign to global
  globalThis.document = elementFactory as unknown as Document;
  globalThis.window = windowMock;
}

function createStyleProxy(): CSSStyleDeclaration {
  const style: Record<string, string> = {};

  return new Proxy(style, {
    get: (target, prop) => {
      return target[prop as string] ?? '';
    },
    set: (target, prop, value) => {
      target[prop as string] = String(value);
      return true;
    },
  }) as CSSStyleDeclaration;
}

function createCanvasElement(): HTMLCanvasElement {
  let width = 0;
  let height = 0;
  const style = createStyleProxy();
  const context2D = createMockContext2D(() => ({ width, height, style }));

  const element = {
    tagName: 'CANVAS',
    nodeName: 'CANVAS',
    nodeType: 1,

    get style() {
      return style;
    },
    get width() {
      return width;
    },
    set width(val: number) {
      width = val;
    },
    get height() {
      return height;
    },
    set height(val: number) {
      height = val;
    },

    // This is what jsdom calls - patch the instance, not the prototype
    getContext: (contextId: string) => {
      if (contextId === '2d') {
        return context2D;
      }
      return null;
    },

    appendChild: () => {},
    removeChild: () => {},
    setAttribute: () => {},
    getAttribute: () => null,

    addEventListener: () => {},
    removeEventListener: () => {},
  } as unknown as HTMLCanvasElement;

  return element;
}

function createMockContext2D(
  getCanvas: () => { width: number; height: number; style: CSSStyleDeclaration },
): CanvasRenderingContext2D {
  const state = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '10px sans-serif',
    textAlign: 'left' as CanvasTextAlign,
    textBaseline: 'top' as CanvasTextBaseline,
  };

  return {
    get canvas() {
      return getCanvas() as unknown as HTMLCanvasElement;
    },
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(val: string | CanvasGradient | CanvasPattern) {
      state.fillStyle = val as string;
    },
    get strokeStyle() {
      return state.strokeStyle;
    },
    set strokeStyle(val: string | CanvasGradient | CanvasPattern) {
      state.strokeStyle = val as string;
    },
    get lineWidth() {
      return state.lineWidth;
    },
    set lineWidth(val: number) {
      state.lineWidth = val;
    },
    get globalAlpha() {
      return state.globalAlpha;
    },
    set globalAlpha(val: number) {
      state.globalAlpha = val;
    },
    get font() {
      return state.font;
    },
    set font(val: string) {
      state.font = val;
    },
    get textAlign() {
      return state.textAlign;
    },
    set textAlign(val: CanvasTextAlign) {
      state.textAlign = val;
    },
    get textBaseline() {
      return state.textBaseline;
    },
    set textBaseline(val: CanvasTextBaseline) {
      state.textBaseline = val;
    },
    // Drawing methods (no-op for unit tests)
    clearRect: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: (_x: number, _y: number) => {},
    lineTo: (_x: number, _y: number) => {},
    arc: (
      _x: number,
      _y: number,
      _radius: number,
      _startAngle: number,
      _endAngle: number,
      _counterclockwise?: boolean,
    ) => {},
    rect: (_x: number, _y: number, _w: number, _h: number) => {},
    fill: () => {},
    stroke: () => {},
    fillText: (_text: string, _x: number, _y: number) => {},
    strokeText: (_text: string, _x: number, _y: number) => {},
    measureText: (_text: string) => ({ width: 0 }) as TextMetrics,
    save: () => {},
    restore: () => {},
    scale: (_x: number, _y: number) => {},
    rotate: (_angle: number) => {},
    translate: (_x: number, _y: number) => {},
    transform: (_a: number, _b: number, _c: number, _d: number, _e: number, _f: number) => {},
    setTransform: (_a: number, _b: number, _c: number, _d: number, _e: number, _f: number) => {},
    // overload: setTransform with DOMMatrix2DInit - _transform prefix for unused param
    setTransform: (_transform?: DOMMatrix2DInit) => {},
    createLinearGradient: (_x0: number, _y0: number, _x1: number, _y1: number) =>
      ({}) as CanvasGradient,
    createRadialGradient: (
      _x0: number,
      _y0: number,
      _r0: number,
      _x1: number,
      _y1: number,
      _r1: number,
    ) => ({}) as CanvasGradient,
    createPattern: (_image: CanvasImageSource, _repetition: string) => null as CanvasPattern | null,
    clip: () => {},
    isPointInPath: (_x: number, _y: number) => false,
    drawImage: () => {},
    getImageData: (_x: number, _y: number, _w: number, _h: number) =>
      ({
        data: new Uint8ClampedArray(_w * _h * 4),
        width: _w,
        height: _h,
      }) as ImageData,
    putImageData: () => {},
    createImageData: (_w: number, _h: number) =>
      ({
        data: new Uint8ClampedArray(_w * _h * 4),
        width: _w,
        height: _h,
      }) as ImageData,
  } as CanvasRenderingContext2D;
}
