import { type CSSProperties, type FC, useEffect, useRef } from 'react';
import { DEFAULT_GRADIENT_CSS, WALLPAPER_MAX_PIXEL_RATIO } from '../../constants/wallpaper';
import type { WallpaperShaderPreset } from '../../interfaces/ISettingsState';
import { WALLPAPER_FRAGMENT_SHADERS, WALLPAPER_VERTEX_SHADER } from './wallpaperShaders';

export interface WebGLWallpaperCanvasProps {
  preset: WallpaperShaderPreset;
  /** Animation speed multiplier. */
  speed: number;
  /** Brightness multiplier. */
  intensity: number;
  style?: CSSProperties;
}

function getWallpaperContext(canvas: HTMLCanvasElement): WebGLRenderingContext | null {
  try {
    const context = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    }) as WebGLRenderingContext | null;
    return context ?? null;
  } catch {
    return null;
  }
}

function compileShader(
  context: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = context.createShader(type);
  if (!shader) return null;

  context.shaderSource(shader, source);
  context.compileShader(shader);

  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    console.warn('[wallpaper] shader compilation failed:', context.getShaderInfoLog(shader));
    context.deleteShader(shader);
    return null;
  }
  return shader;
}

function createWallpaperProgram(
  context: WebGLRenderingContext,
  preset: WallpaperShaderPreset,
): WebGLProgram | null {
  const vertex = compileShader(context, context.VERTEX_SHADER, WALLPAPER_VERTEX_SHADER);
  const fragment = compileShader(
    context,
    context.FRAGMENT_SHADER,
    WALLPAPER_FRAGMENT_SHADERS[preset],
  );

  if (!vertex || !fragment) {
    if (vertex) context.deleteShader(vertex);
    if (fragment) context.deleteShader(fragment);
    return null;
  }

  const program = context.createProgram();
  if (!program) {
    context.deleteShader(vertex);
    context.deleteShader(fragment);
    return null;
  }

  context.attachShader(program, vertex);
  context.attachShader(program, fragment);
  context.linkProgram(program);
  context.deleteShader(vertex);
  context.deleteShader(fragment);

  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    console.warn('[wallpaper] program link failed:', context.getProgramInfoLog(program));
    context.deleteProgram(program);
    return null;
  }

  return program;
}

/**
 * Animated WebGL background used when `wallpaperModule === 'webgl'`.
 *
 * Performance contract:
 * - a single `requestAnimationFrame` loop, delta-time based (frame-rate independent);
 * - the loop is cancelled while the document is hidden and while the parsed
 *   `prefers-reduced-motion` preference is `reduce` (a static frame is kept);
 * - `devicePixelRatio` is clamped to `WALLPAPER_MAX_PIXEL_RATIO` (fill-rate guard);
 * - every GPU resource is released on unmount (and on preset change).
 *
 * When WebGL is unavailable the canvas keeps the default gradient as a poster,
 * so the desktop never renders a black rectangle.
 */
const WebGLWallpaperCanvas: FC<WebGLWallpaperCanvasProps> = ({
  preset,
  speed,
  intensity,
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paramsRef = useRef({ speed, intensity });

  useEffect(() => {
    paramsRef.current = { speed, intensity };
  }, [speed, intensity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const context = getWallpaperContext(canvas);
    if (!context) return undefined;

    const program = createWallpaperProgram(context, preset);
    if (!program) return undefined;

    const buffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, buffer);
    // Fullscreen triangle (covers the viewport with a single primitive).
    context.bufferData(
      context.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      context.STATIC_DRAW,
    );

    const positionLocation = context.getAttribLocation(program, 'a_position');
    const resolutionLocation = context.getUniformLocation(program, 'u_resolution');
    const timeLocation = context.getUniformLocation(program, 'u_time');
    const intensityLocation = context.getUniformLocation(program, 'u_intensity');

    context.useProgram(program);
    context.enableVertexAttribArray(positionLocation);
    context.vertexAttribPointer(positionLocation, 2, context.FLOAT, false, 0, 0);

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    let elapsed = 0;
    let rafId = 0;
    let running = false;
    let lastFrame = 0;
    let reducedMotion = motionQuery?.matches ?? false;

    const draw = (time: number) => {
      context.uniform2f(resolutionLocation, canvas.width, canvas.height);
      context.uniform1f(timeLocation, time);
      context.uniform1f(intensityLocation, paramsRef.current.intensity);
      context.drawArrays(context.TRIANGLES, 0, 3);
    };

    const tick = (now: number) => {
      // Clamp long gaps (tab restore, GC pause) so the shader never jumps.
      const delta = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      elapsed += delta * paramsRef.current.speed;
      draw(elapsed);
      if (running) rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || reducedMotion || document.hidden) return;
      running = true;
      lastFrame = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(rafId);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, WALLPAPER_MAX_PIXEL_RATIO);
      const width = Math.max(Math.round(canvas.clientWidth * ratio), 1);
      const height = Math.max(Math.round(canvas.clientHeight * ratio), 1);
      if (canvas.width === width && canvas.height === height) return;

      canvas.width = width;
      canvas.height = height;
      context.viewport(0, 0, width, height);
      // Repaint once at the new size when the loop is paused.
      if (!running) draw(elapsed);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stop();
        return;
      }
      lastFrame = performance.now();
      start();
    };

    const handleMotionPreference = () => {
      reducedMotion = motionQuery?.matches ?? false;
      if (reducedMotion) {
        stop();
        elapsed = 0;
        draw(elapsed);
        return;
      }
      start();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionQuery?.addEventListener?.('change', handleMotionPreference);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    start();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery?.removeEventListener?.('change', handleMotionPreference);
      context.deleteProgram(program);
      if (buffer) context.deleteBuffer(buffer);
    };
  }, [preset]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="webgl-wallpaper"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'block',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        // Poster + graceful fallback: visible before the first frame and whenever
        // WebGL is unavailable (missing context or shader compile failure).
        backgroundImage: DEFAULT_GRADIENT_CSS,
        ...style,
      }}
    />
  );
};

export default WebGLWallpaperCanvas;
