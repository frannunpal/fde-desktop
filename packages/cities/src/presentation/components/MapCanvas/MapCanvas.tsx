/**
 * MapCanvas - 2D canvas renderer for city map
 *
 * Uses DomainController, CanvasWrapper, CanvasRenderer from Phase 7.
 * Implements ResizeObserver for responsive sizing.
 *
 * @see ACTION_PLAN.md - Fase 9
 * @see src/Presentation/Hooks/useJsDos.ts for ResizeObserver pattern
 */

import { type FC, useRef, useEffect, useCallback } from 'react';
import { Vector2 } from 'three';
import { DomainController } from '../../../infrastructure/adapters/DomainController';
import { CanvasWrapper } from '../../../infrastructure/adapters/CanvasWrapper';
import { CanvasRenderer } from '../../../infrastructure/adapters/CanvasRenderer';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { COLOUR_SCHEMES } from '../../../domain/entities';

// ============================================================================
// Props
// ============================================================================

export interface MapCanvasProps {
  /** Called when building is clicked */
  onBuildingClick?: (buildingId: string) => void;
  /** Called when building is hovered */
  onBuildingHover?: (buildingId: string | null) => void;
}

// ============================================================================
// Component
// ============================================================================

/**
 * 2D canvas component for rendering city map.
 */
export const MapCanvas: FC<MapCanvasProps> = ({ onBuildingClick, onBuildingHover }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<{
    controller: DomainController;
    wrapper: CanvasWrapper;
    renderer: CanvasRenderer;
  } | null>(null);

  const mapData = useCitiesStore(s => s.mapData);
  const buildings = useCitiesStore(s => s.buildings);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);

  // Initialize renderer
  const initRenderer = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) return false;

    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    if (width === 0 || height === 0) return false;

    // Set explicit canvas dimensions to match container (accounting for DPR)
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Clear canvas before creating new context
    const tempCtx = canvas.getContext('2d');
    if (tempCtx) {
      tempCtx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const controller = new DomainController(width, height);
    const wrapper = new CanvasWrapper(canvas, width, height);
    const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];
    const renderer = new CanvasRenderer(controller, wrapper, scheme);

    rendererRef.current = { controller, wrapper, renderer };
    return true;
  }, [colorSchemeId]);

  // Render on data change or when renderer becomes available
  useEffect(() => {
    if (!mapData) return;

    // Try to initialize renderer if not available
    if (!rendererRef.current) {
      const success = initRenderer();
      if (!success) {
        // Retry after a small delay to allow DOM to settle
        setTimeout(() => {
          const retrySuccess = initRenderer();
          if (retrySuccess) {
            rendererRef.current?.renderer.draw(mapData, buildings);
          }
        }, 50);
        return;
      }
    }

    rendererRef.current?.renderer.draw(mapData, buildings);
  }, [mapData, buildings, initRenderer]);

  // Re-init on color scheme change
  useEffect(() => {
    initRenderer();
  }, [colorSchemeId, initRenderer]);

  // Mouse handlers
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!onBuildingHover || !rendererRef.current || !buildings.length) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Convert screen to world coordinates
      const worldPoint = rendererRef.current.controller.screenToWorld(new Vector2(x, y));

      // Find building under cursor (simple point-in-polygon check)
      // TODO: Optimize with spatial index
      for (const building of buildings) {
        if (pointInPolygon(worldPoint, building.footprint)) {
          onBuildingHover(building.id);
          return;
        }
      }

      onBuildingHover(null);
    },
    [buildings, onBuildingHover],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!onBuildingClick || !rendererRef.current || !buildings.length) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const worldPoint = rendererRef.current.controller.screenToWorld(new Vector2(x, y));

      for (const building of buildings) {
        if (pointInPolygon(worldPoint, building.footprint)) {
          onBuildingClick(building.id);
          return;
        }
      }
    },
    [buildings, onBuildingClick],
  );

  // Create canvas element manually and manage it
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Create canvas element
    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // Update ref to point to created canvas
    canvasRef.current = canvas;

    // Setup ResizeObserver to handle size changes
    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (!entry) return;

      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        // Update canvas dimensions
        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;

        // If renderer exists, update its dimensions; otherwise create it
        if (rendererRef.current) {
          rendererRef.current.controller.updateDimensions(width, height);
          rendererRef.current.wrapper.updateContainerSize(width, height);
          // Redraw if we have data
          if (mapData && buildings) {
            rendererRef.current.renderer.draw(mapData, buildings);
          }
        } else {
          initRenderer();
        }
      }
    });

    observer.observe(container);

    // Cleanup
    return () => {
      observer.disconnect();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      rendererRef.current = null;
    };
  }, [initRenderer, mapData, buildings]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', overflow: 'hidden' }}
      onMouseMove={handleMouseMove}
      onClick={handleClick}
    />
  );
};

// ============================================================================
// Helpers
// ============================================================================

/**
 * Check if point is inside polygon (ray casting)
 */
function pointInPolygon(point: Vector2, polygon: Vector2[]): boolean {
  if (polygon.length < 3) return false;

  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}
