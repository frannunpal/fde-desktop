/**
 * useCanvasInteraction - Hook for canvas zoom and pan
 *
 * Provides scroll wheel zoom and drag to pan functionality.
 * Matches behavior from MapGenerator's domain_controller.ts and drag_controller.ts.
 *
 * @see ACTION_PLAN.md - 9C
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Vector2, MathUtils } from 'three';
import { DomainController } from '../../Infrastructure/Adapters/DomainController';
import { ZOOM_LIMITS } from '../../Shared/Constants';

/**
 * Zoom speed multiplier (same as MapGenerator)
 */
const ZOOM_SPEED = 0.96;

/**
 * Scroll detection delay in ms (same as MapGenerator)
 */
const SCROLL_DELAY = 100;

/**
 * Minimum drag distance in world space to start panning
 */
const MIN_DRAG_DISTANCE = 5;

interface UseCanvasInteractionOptions {
  /** Domain controller instance */
  controller: DomainController | null;
  /** Called when zoom changes */
  onZoomChange?: (zoom: number) => void;
  /** Called when pan changes */
  onPanChange?: () => void;
}

interface UseCanvasInteractionReturn {
  /** Ref to attach to container element */
  containerRef: React.RefObject<HTMLDivElement | null>;
  /** Whether user is currently dragging */
  isDragging: boolean;
  /** Whether user is currently scrolling */
  isScrolling: boolean;
  /** Current cursor style */
  cursor: 'grab' | 'grabbing' | 'default';
  /** Reset view to default */
  resetView: () => void;
  /** Zoom in by one step */
  zoomIn: () => void;
  /** Zoom out by one step */
  zoomOut: () => void;
}

/**
 * Hook for managing canvas zoom and pan interactions.
 *
 * Features:
 * - Scroll wheel zoom (towards cursor)
 * - Drag to pan
 * - Touch support
 * - Cursor feedback
 */
export function useCanvasInteraction(
  options: UseCanvasInteractionOptions,
): UseCanvasInteractionReturn {
  const { controller, onZoomChange, onPanChange } = options;

  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [cursor, setCursor] = useState<'grab' | 'grabbing' | 'default'>('grab');

  // Track drag start position
  const dragStartRef = useRef<Vector2 | null>(null);
  const lastScrollTimeRef = useRef<number>(-SCROLL_DELAY);

  // Clamp zoom to limits
  const clampZoom = useCallback((zoom: number): number => {
    return MathUtils.clamp(zoom, ZOOM_LIMITS.min, ZOOM_LIMITS.max);
  }, []);

  // Handle scroll wheel zoom
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (!controller) return;

      e.preventDefault();

      const container = containerRef.current;
      if (!container) return;

      // Update scroll time
      lastScrollTimeRef.current = Date.now();
      setIsScrolling(true);

      // Get mouse position relative to container
      const rect = container.getBoundingClientRect();
      const screenPoint = new Vector2(e.clientX - rect.left, e.clientY - rect.top);

      // Calculate new zoom
      const delta = e.deltaY;
      const currentZoom = controller.zoom;
      const newZoom = clampZoom(delta > 0 ? currentZoom * ZOOM_SPEED : currentZoom / ZOOM_SPEED);

      // Zoom towards cursor position
      controller.zoomAtPoint(screenPoint, newZoom);

      onZoomChange?.(controller.zoom);
      onPanChange?.();
    },
    [controller, clampZoom, onZoomChange, onPanChange],
  );

  // === Refs for stale-closure-free event handlers ===
  const isDraggingRef = useRef(false);

  // Sync ref with state (keeps handlers stable while state triggers re-renders)
  useEffect(() => {
    isDraggingRef.current = isDragging;
  }, [isDragging]);

  // Handle mouse down (start drag)
  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      if (!controller) return;

      // Left button only
      if (e.button !== 0) return;

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      dragStartRef.current = new Vector2(e.clientX - rect.left, e.clientY - rect.top);
      setIsDragging(true);
      setCursor('grabbing');
    },
    [controller],
  );

  // Handle mouse move (pan)
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!controller || !isDraggingRef.current || !dragStartRef.current) return;

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const currentPoint = new Vector2(e.clientX - rect.left, e.clientY - rect.top);
      const delta = currentPoint.clone().sub(dragStartRef.current);

      // Check minimum drag distance
      if (delta.length() < MIN_DRAG_DISTANCE) return;

      // Pan in screen space (inverted)
      controller.pan(delta.negate());

      // Update start position for next frame
      dragStartRef.current = currentPoint;

      onPanChange?.();
    },
    [controller, onPanChange],
  );

  // Handle mouse up (end drag)
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    dragStartRef.current = null;
    setCursor('grab');
  }, []);

  // Handle mouse leave (end drag if leaving container)
  const handleMouseLeave = useCallback(() => {
    if (isDraggingRef.current) {
      setIsDragging(false);
      dragStartRef.current = null;
      setCursor('grab');
    }
  }, []);

  // Reset view
  const resetView = useCallback(() => {
    if (!controller) return;
    controller.reset();
    onZoomChange?.(controller.zoom);
    onPanChange?.();
  }, [controller, onZoomChange, onPanChange]);

  // Zoom in
  const zoomIn = useCallback(() => {
    if (!controller) return;
    const newZoom = clampZoom(controller.zoom / ZOOM_SPEED);
    // Zoom to center
    const center = new Vector2(controller.width / 2, controller.height / 2);
    controller.zoomAtPoint(center, newZoom);
    onZoomChange?.(controller.zoom);
    onPanChange?.();
  }, [controller, clampZoom, onZoomChange, onPanChange]);

  // Zoom out
  const zoomOut = useCallback(() => {
    if (!controller) return;
    const newZoom = clampZoom(controller.zoom * ZOOM_SPEED);
    const center = new Vector2(controller.width / 2, controller.height / 2);
    controller.zoomAtPoint(center, newZoom);
    onZoomChange?.(controller.zoom);
    onPanChange?.();
  }, [controller, clampZoom, onZoomChange, onPanChange]);

  // Update scrolling state with debounce
  useEffect(() => {
    if (!isScrolling) return;

    const timer = setTimeout(() => {
      setIsScrolling(false);
    }, SCROLL_DELAY);

    return () => clearTimeout(timer);
  }, [isScrolling]);

  // Attach event listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Wheel event with passive: false to allow preventDefault
    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [handleWheel, handleMouseDown, handleMouseMove, handleMouseUp, handleMouseLeave]);

  return {
    containerRef,
    isDragging,
    isScrolling,
    cursor,
    resetView,
    zoomIn,
    zoomOut,
  };
}
