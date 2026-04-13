/**
 * MapCanvas - 2D canvas renderer for city map
 *
 * Uses DomainController, CanvasWrapper, CanvasRenderer from Phase 7.
 * Implements ResizeObserver for responsive sizing.
 * Uses useCanvasInteraction for zoom and pan.
 *
 * @see ACTION_PLAN.md - Fase 9C
 * @see src/Presentation/Hooks/useJsDos.ts for ResizeObserver pattern
 */

import { type FC, useRef, useEffect, useCallback, useState } from 'react';
import { Vector2 } from 'three';
import { DomainController } from '../../../infrastructure/adapters/DomainController';
import { CanvasWrapper } from '../../../infrastructure/adapters/CanvasWrapper';
import { CanvasRenderer } from '../../../infrastructure/adapters/CanvasRenderer';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { COLOUR_SCHEMES } from '../../../domain/entities';
import { useCanvasInteraction } from '../../hooks/useCanvasInteraction';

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
  const controllerRef = useRef<DomainController | null>(null);
  const wrapperRef = useRef<CanvasWrapper | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Track when controller is ready
  const [isReady, setIsReady] = useState(false);

  const mapData = useCitiesStore(s => s.mapData);
  const buildings = useCitiesStore(s => s.buildings);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);

  // Re-render when data changes
  const reRender = useCallback(() => {
    if (!mapData || !rendererRef.current) return;
    rendererRef.current.draw(mapData, buildings);
  }, [mapData, buildings]);

  // Initialize renderer on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
    const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];
    const renderer = new CanvasRenderer(controller, wrapper, scheme);

    controllerRef.current = controller;
    wrapperRef.current = wrapper;
    rendererRef.current = renderer;

    // Initial render
    if (mapData) {
      renderer.draw(mapData, buildings);
    }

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
  }, []); // Only run once on mount

  // Handle color scheme changes
  useEffect(() => {
    if (!controllerRef.current || !wrapperRef.current || !mapData) return;

    const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];
    const renderer = new CanvasRenderer(controllerRef.current, wrapperRef.current, scheme);
    rendererRef.current = renderer;
    renderer.draw(mapData, buildings);
  }, [colorSchemeId, mapData, buildings]);

  // Re-render when mapData or buildings change
  useEffect(() => {
    if (!mapData || !rendererRef.current) return;
    rendererRef.current.draw(mapData, buildings);
  }, [mapData, buildings]);

  // Canvas interaction hook - only enable when controller is ready
  const { containerRef, cursor, isDragging, isScrolling } = useCanvasInteraction({
    controller: isReady ? controllerRef.current : null,
    onZoomChange: () => reRender(),
    onPanChange: () => reRender(),
  });


  // Mouse handlers for building interaction
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!onBuildingHover || !controllerRef.current || !buildings.length) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Convert screen to world coordinates
      const worldPoint = controllerRef.current.screenToWorld(new Vector2(x, y));

      // Find building under cursor (simple point-in-polygon check)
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
      if (!onBuildingClick || !controllerRef.current || !buildings.length) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const worldPoint = controllerRef.current.screenToWorld(new Vector2(x, y));

      for (const building of buildings) {
        if (pointInPolygon(worldPoint, building.footprint)) {
          onBuildingClick(building.id);
          return;
        }
      }
    },
    [buildings, onBuildingClick],
  );

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: isDragging ? 'grabbing' : isScrolling ? 'default' : cursor,
      }}
      onMouseMove={handleMouseMove}
      onClick={handleClick}
    >
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
    </div>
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
