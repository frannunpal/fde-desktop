/**
 * PerfOverlay tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PerfOverlay } from './PerfOverlay';

describe('PerfOverlay', () => {
  const mockGl = {
    info: {
      render: { calls: 10, triangles: 5000 },
      memory: { geometries: 5, textures: 2 },
      programs: { length: 3 },
    },
    getContext: () => ({
      getParameter: () => 'Mock GPU Renderer',
    }),
  };

  let rafId = 0;

  beforeEach(() => {
    vi.clearAllMocks();
    rafId = 0;

    global.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      return ++rafId;
    });

    global.cancelAnimationFrame = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing when gl is null', () => {
    const { container } = render(<PerfOverlay gl={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing initially before stats are collected', () => {
    const { container } = render(<PerfOverlay gl={mockGl as unknown as WebGLRenderingContext} />);
    expect(container.firstChild).toBeNull();
  });

  it('sets up animation frame loop when gl is provided', () => {
    render(<PerfOverlay gl={mockGl as unknown as WebGLRenderingContext} />);
    expect(global.requestAnimationFrame).toHaveBeenCalled();
  });

  it('does not set up animation frame when gl is null', () => {
    render(<PerfOverlay gl={null} />);
    expect(global.requestAnimationFrame).not.toHaveBeenCalled();
  });
});