// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import WebGLWallpaperCanvas from './WebGLWallpaperCanvas';

/**
 * The canvas owns a real rAF/WebGL lifecycle, so this fake mirrors every GL call
 * the component makes: a missing method fails the test loudly.
 */
interface FakeGl {
  /** The object handed to the canvas as its `webgl` context. */
  context: WebGLRenderingContext;
  drawArrays: Mock<(mode: number, first: number, count: number) => void>;
  uniform1f: Mock<(location: unknown, value: number) => void>;
  deleteProgram: Mock<(program: unknown) => void>;
  deleteBuffer: Mock<(buffer: unknown) => void>;
  getExtension: Mock<(name: string) => unknown>;
}

function createFakeGl(): FakeGl {
  const drawArrays: FakeGl['drawArrays'] = vi.fn();
  const uniform1f: FakeGl['uniform1f'] = vi.fn();
  const deleteProgram: FakeGl['deleteProgram'] = vi.fn();
  const deleteBuffer: FakeGl['deleteBuffer'] = vi.fn();
  const getExtension: FakeGl['getExtension'] = vi.fn(() => ({ loseContext: vi.fn() }));

  const context = {
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    VERTEX_SHADER: 35633,
    FRAGMENT_SHADER: 35632,
    ARRAY_BUFFER: 34962,
    STATIC_DRAW: 35044,
    FLOAT: 5126,
    TRIANGLES: 4,
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    getShaderInfoLog: vi.fn(() => ''),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    getProgramInfoLog: vi.fn(() => ''),
    createBuffer: vi.fn(() => ({})),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    getAttribLocation: vi.fn(() => 0),
    getUniformLocation: vi.fn(() => ({})),
    useProgram: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    uniform2f: vi.fn(),
    viewport: vi.fn(),
    drawArrays,
    uniform1f,
    deleteProgram,
    deleteBuffer,
    getExtension,
  } as unknown as WebGLRenderingContext;

  return { context, drawArrays, uniform1f, deleteProgram, deleteBuffer, getExtension };
}

let pendingFrames: Map<number, FrameRequestCallback>;
let nextRafId: number;
let rafSpy: Mock<(...args: unknown[]) => number>;
let cancelRafSpy: Mock<(...args: unknown[]) => void>;
let fake: FakeGl;

function flushFrame(timestamp: number) {
  const pending = [...pendingFrames.values()];
  pendingFrames.clear();
  pending.forEach(callback => callback(timestamp));
}

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
}

function stubGetContext(value: WebGLRenderingContext | null) {
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext') as unknown as Mock<
    (contextId: string, options?: unknown) => unknown
  >;
  spy.mockReturnValue(value);
}

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: reduce && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })),
  );
}

beforeEach(() => {
  pendingFrames = new Map();
  nextRafId = 0;
  rafSpy = vi.fn((callback: FrameRequestCallback) => {
    const id = ++nextRafId;
    pendingFrames.set(id, callback);
    return id;
  });
  cancelRafSpy = vi.fn((id: unknown) => {
    pendingFrames.delete(id as number);
  });
  vi.stubGlobal('requestAnimationFrame', rafSpy);
  vi.stubGlobal('cancelAnimationFrame', cancelRafSpy);

  fake = createFakeGl();
  stubGetContext(fake.context);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  setDocumentHidden(false);
});

describe('WebGLWallpaperCanvas', () => {
  it('keeps scheduling frames and advancing shader time while visible', () => {
    render(<WebGLWallpaperCanvas preset="plasma" speed={1} intensity={1} />);

    expect(rafSpy).toHaveBeenCalledTimes(1);
    flushFrame(1000);
    flushFrame(1016);

    expect(fake.drawArrays).toHaveBeenCalledTimes(3);

    const timeLocation = fake.uniform1f.mock.calls[0]?.[0];
    const times = fake.uniform1f.mock.calls
      .filter(([location]) => location === timeLocation)
      .map(([, value]) => value);
    expect(times).toHaveLength(3);
    expect(times[2]).toBeGreaterThan(times[1]);
  });

  it('stops the loop while the document is hidden and resumes on return', () => {
    render(<WebGLWallpaperCanvas preset="aurora" speed={1} intensity={1} />);
    flushFrame(1000);
    const drawsBeforeHide = fake.drawArrays.mock.calls.length;

    setDocumentHidden(true);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(pendingFrames.size).toBe(0);
    flushFrame(2000);
    expect(fake.drawArrays).toHaveBeenCalledTimes(drawsBeforeHide);
    expect(cancelRafSpy).toHaveBeenCalled();

    setDocumentHidden(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(pendingFrames.size).toBe(1);
    flushFrame(2500);
    expect(fake.drawArrays.mock.calls.length).toBeGreaterThan(drawsBeforeHide);
  });

  it('renders a single static frame when the user prefers reduced motion', () => {
    stubReducedMotion(true);

    render(<WebGLWallpaperCanvas preset="waves" speed={1} intensity={1} />);

    expect(fake.drawArrays).toHaveBeenCalledTimes(1);
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it('keeps the context alive when the preset changes and redraws with the new one', () => {
    const { rerender } = render(<WebGLWallpaperCanvas preset="plasma" speed={1} intensity={1} />);

    rerender(<WebGLWallpaperCanvas preset="aurora" speed={1} intensity={1} />);

    // The context is bound to the canvas for its whole lifetime: losing it here
    // would leave the desktop with a permanently dead canvas.
    expect(fake.getExtension).not.toHaveBeenCalled();
    expect(fake.deleteProgram).toHaveBeenCalledTimes(1);
    expect(fake.deleteBuffer).toHaveBeenCalledTimes(1);

    flushFrame(4000);
    flushFrame(4016);
    // 1 poster frame + 2 frames from the re-scheduled loop.
    expect(fake.drawArrays).toHaveBeenCalledTimes(3);
  });

  it('releases the GPU resources on unmount without losing the shared canvas context', () => {
    const { unmount } = render(<WebGLWallpaperCanvas preset="plasma" speed={1} intensity={1} />);

    unmount();

    expect(fake.deleteProgram).toHaveBeenCalledTimes(1);
    expect(fake.deleteBuffer).toHaveBeenCalledTimes(1);
    // Losing the context would break a StrictMode remount: `getContext('webgl')`
    // returns the same (now lost) context and every shader compile fails.
    expect(fake.getExtension).not.toHaveBeenCalled();
    expect(cancelRafSpy).toHaveBeenCalled();
  });

  it('falls back to the gradient poster when WebGL is unavailable', () => {
    stubGetContext(null);

    render(<WebGLWallpaperCanvas preset="plasma" speed={1} intensity={1} />);

    const canvas = screen.getByTestId('webgl-wallpaper');
    expect(canvas.style.backgroundImage).toContain('gradient');
    expect(fake.drawArrays).not.toHaveBeenCalled();
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
