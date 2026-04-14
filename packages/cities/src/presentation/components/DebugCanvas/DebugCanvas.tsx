/**
 * DebugCanvas - Tensor field visualization component for DebugView
 *
 * Uses DomainController, CanvasWrapper, DebugRenderer.
 * Renders cross glyphs showing major/minor eigenvectors.
 * Allows toggling of tensor display options from citiesStore.
 *
 * @see ACTION_PLAN.md - 9L
 */

import { type FC, useRef, useEffect, useCallback, useState } from 'react';
import { DomainController } from '../../../infrastructure/adapters/DomainController';
import { CanvasWrapper } from '../../../infrastructure/adapters/CanvasWrapper';
import {
  DebugRenderer,
  type DebugRenderOptions,
} from '../../../infrastructure/adapters/DebugRenderer';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { useCanvasInteraction } from '../../hooks/useCanvasInteraction';
import { useShallow } from 'zustand/react/shallow';

// ============================================================================
// Component
// ============================================================================

/**
 * Debug canvas component for tensor field visualization.
 * Renders cross glyphs showing major (red) and minor (blue) eigenvectors.
 */
export const DebugCanvas: FC = () => {
  const controllerRef = useRef<DomainController | null>(null);
  const wrapperRef = useRef<CanvasWrapper | null>(null);
  const rendererRef = useRef<DebugRenderer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Track when controller is ready
  const [isReady, setIsReady] = useState(false);

  // Get tensorField and debug options from store with memoized selector
  const { tensorField, debugShowTensors, debugShowCenters, debugShowGridLines, tensorSpacing } =
    useCitiesStore(
      useShallow(s => ({
        tensorField: s.tensorField,
        debugShowTensors: s.debugShowTensors,
        debugShowCenters: s.debugShowCenters,
        debugShowGridLines: s.debugShowGridLines,
        tensorSpacing: s.tensorSpacing,
      })),
    );

  // Re-render function
  const reRender = useCallback(() => {
    if (!rendererRef.current) return;
    rendererRef.current.draw();
  }, []);

  // Initialize renderer when tensorField is available
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !tensorField) return;

    const container = canvas.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    if (width === 0 || height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const controller = new DomainController(width, height);
    const wrapper = new CanvasWrapper(canvas, width, height);

    const options: DebugRenderOptions = {
      showTensors: debugShowTensors,
      showCenters: debugShowCenters,
      showGridLines: debugShowGridLines,
      tensorSpacing,
    };

    const renderer = new DebugRenderer(controller, wrapper, tensorField, options);

    controllerRef.current = controller;
    wrapperRef.current = wrapper;
    rendererRef.current = renderer;

    renderer.draw();
    setIsReady(true);

    // ResizeObserver for responsive sizing
    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (!entry) return;

      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        if (controllerRef.current && wrapperRef.current) {
          controllerRef.current.updateDimensions(width, height);
          wrapperRef.current.updateContainerSize(width, height);
          reRender();
        }
      }
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
      controllerRef.current = null;
      wrapperRef.current = null;
      rendererRef.current = null;
      setIsReady(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update options when debug toggles change
  useEffect(() => {
    if (!rendererRef.current) return;

    rendererRef.current.updateOptions({
      showTensors: debugShowTensors,
      showCenters: debugShowCenters,
      showGridLines: debugShowGridLines,
      tensorSpacing,
    });

    reRender();
  }, [debugShowTensors, debugShowCenters, debugShowGridLines, tensorSpacing, reRender]);

  // Canvas interaction hook - pan/zoom
  const { containerRef, cursor, isDragging, isScrolling } = useCanvasInteraction({
    controller: isReady ? controllerRef.current : null,
    onZoomChange: () => reRender(),
    onPanChange: () => reRender(),
  });

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: isDragging ? 'grabbing' : isScrolling ? 'default' : cursor,
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
};
