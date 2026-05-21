/**
 * MapCanvas - 2D canvas renderer for city map
 *
 * Uses DomainController, CanvasWrapper, CanvasRenderer from Phase 7.
 * Uses useResizeObserver for responsive sizing.
 * Uses useCanvasInteraction for zoom and pan.
 *
 * @see ACTION_PLAN.md - Fase 9C
 * @see src/Presentation/Hooks/useJsDos.ts for ResizeObserver pattern
 */

import { type FC, useRef, useEffect, useCallback, useState } from 'react';
import { Vector2 } from 'three';
import { DomainController } from '../../../Infrastructure/Adapters/DomainController';
import { CanvasWrapper } from '../../../Infrastructure/Adapters/CanvasWrapper';
import { CanvasRenderer } from '../../../Infrastructure/Adapters/CanvasRenderer';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { COLOUR_SCHEMES } from '../../../Domain/Entities';
import { useCanvasInteraction } from '../../Hooks/useCanvasInteraction';
import { useResizeObserver } from '../../Hooks/useResizeObserver';
import { PolygonUtil } from '../../../Domain/Geometry/PolygonUtil';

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
  const [controller, setController] = useState<DomainController | null>(null);

  const mapData = useCitiesStore(s => s.mapData);
  const buildings = useCitiesStore(s => s.buildings);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const hoveredBuildingId = useCitiesStore(s => s.hoveredBuildingId);
  const selectedBuildingId = useCitiesFilterStore(s => s.selectedBuildingId);

  // Re-render when data or interaction state changes
  const reRender = useCallback(() => {
    if (!mapData || !rendererRef.current) return;
    rendererRef.current.draw(mapData, buildings, hoveredBuildingId, selectedBuildingId);
  }, [mapData, buildings, hoveredBuildingId, selectedBuildingId]);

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
    const renderer = new CanvasRenderer(controller, wrapper, scheme, {
      angle: sunAngle,
      elevation: sunElevation,
    });

    controllerRef.current = controller;
    setController(controller);
    wrapperRef.current = wrapper;
    rendererRef.current = renderer;

    // Initial render
    if (mapData) {
      renderer.draw(mapData, buildings);
    }

    return () => {
      controllerRef.current = null;
      wrapperRef.current = null;
      rendererRef.current = null;
    };
    // Mount-only cleanup: tear down canvas resources on unmount.
    // Refs stay current without being in the dep array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // === ResizeObserver — merge with canvas interaction ref ===
  const setResizeRef = useResizeObserver(
    useCallback(
      (width: number, height: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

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
      },
      [reRender],
    ),
  );

  // Canvas interaction hook - only enable when controller is ready
  const {
    containerRef: interactionRef,
    cursor,
    isDragging,
    isScrolling,
  } = useCanvasInteraction({
    controller,
    onZoomChange: () => reRender(),
    onPanChange: () => reRender(),
  });

  // Merge both refs into one callback ref
  const containerRef = useCallback(
    (el: HTMLElement | null) => {
      // MutableRefObject cast is intentional: interactionRef comes from useCanvasInteraction
      // which returns a RefObject, but we need to reassign .current in a callback ref.
      // eslint-disable-next-line react-hooks/immutability
      (interactionRef as React.MutableRefObject<HTMLElement | null>).current = el;
      setResizeRef(el);
    },
    [interactionRef, setResizeRef],
  );

  // Mount-effect: recreate renderer on color scheme / sun changes
  useEffect(() => {
    if (!controllerRef.current || !wrapperRef.current || !mapData) return;

    const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];
    const renderer = new CanvasRenderer(controllerRef.current, wrapperRef.current, scheme, {
      angle: sunAngle,
      elevation: sunElevation,
    });
    rendererRef.current = renderer;
    renderer.draw(mapData, buildings, hoveredBuildingId, selectedBuildingId);
  }, [
    colorSchemeId,
    mapData,
    buildings,
    sunAngle,
    sunElevation,
    hoveredBuildingId,
    selectedBuildingId,
  ]);

  // Re-render when mapData, buildings, or interaction state changes
  useEffect(() => {
    reRender();
  }, [reRender]);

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
        if (PolygonUtil.insidePolygon(worldPoint, building.footprint)) {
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
        if (PolygonUtil.insidePolygon(worldPoint, building.footprint)) {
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
        style={{ display: 'block', width: '100%', height: '100%', willChange: 'transform' }}
        data-testid="map-canvas-2d"
      />
    </div>
  );
};
