/**
 * Aero-snap zones (a.k.a. window snapping).
 *
 * Pure value logic shared by the desktop store (which applies a snap) and the
 * Window component (which previews it while dragging). All coordinates are
 * relative to the desktop area — the Rnd parent that hosts every window and
 * whose size the desktop store keeps as `viewportWidth` / `viewportHeight`.
 */

export type SnapZone =
  'left' | 'right' | 'maximized' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface SnapViewport {
  width: number;
  height: number;
}

export interface SnapGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Distance from a viewport edge, in px, that arms a snap zone. */
export const SNAP_EDGE_THRESHOLD = 20;

/** Fraction of the viewport height used as the top and bottom corner bands. */
export const SNAP_CORNER_RATIO = 0.25;

/**
 * Client position of a drag pointer. React-rnd hands back whatever native
 * event the drag produced (mouse or touch), so both shapes are supported.
 */
export const readPointerPosition = (event: unknown): { x: number; y: number } | null => {
  if (typeof event !== 'object' || event === null) return null;
  const e = event as {
    clientX?: unknown;
    clientY?: unknown;
    touches?: { clientX?: unknown; clientY?: unknown }[];
  };
  if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
    return { x: e.clientX, y: e.clientY };
  }
  const touch = e.touches?.[0];
  if (touch && typeof touch.clientX === 'number' && typeof touch.clientY === 'number') {
    return { x: touch.clientX, y: touch.clientY };
  }
  return null;
};

/**
 * Resolves the snap zone armed by a pointer position, or `null` when the
 * pointer is away from every edge (no snap).
 *
 * Corners win over the edges they belong to, so a pointer in the top-left
 * corner band snaps to the top-left quadrant instead of the left half.
 */
export const detectSnapZone = (
  pointerX: number,
  pointerY: number,
  viewport: SnapViewport,
): SnapZone | null => {
  const { width, height } = viewport;
  if (!(width > 0) || !(height > 0)) return null;

  const cornerBand = height * SNAP_CORNER_RATIO;
  const nearLeftEdge = pointerX <= SNAP_EDGE_THRESHOLD;
  const nearRightEdge = pointerX >= width - SNAP_EDGE_THRESHOLD;
  const inTopBand = pointerY <= cornerBand;
  const inBottomBand = pointerY >= height - cornerBand;

  if (nearLeftEdge && inTopBand) return 'top-left';
  if (nearRightEdge && inTopBand) return 'top-right';
  if (nearLeftEdge && inBottomBand) return 'bottom-left';
  if (nearRightEdge && inBottomBand) return 'bottom-right';
  if (pointerY <= SNAP_EDGE_THRESHOLD) return 'maximized';
  if (nearLeftEdge) return 'left';
  if (nearRightEdge) return 'right';
  return null;
};

/** Geometry a window occupies once snapped to `zone`. */
export const getSnapGeometry = (zone: SnapZone, viewport: SnapViewport): SnapGeometry => {
  const { width, height } = viewport;
  const halfWidth = Math.round(width / 2);
  const halfHeight = Math.round(height / 2);
  const right = width - halfWidth;
  const bottom = height - halfHeight;

  switch (zone) {
    case 'left':
      return { x: 0, y: 0, width: halfWidth, height };
    case 'right':
      return { x: right, y: 0, width: halfWidth, height };
    case 'maximized':
      return { x: 0, y: 0, width, height };
    case 'top-left':
      return { x: 0, y: 0, width: halfWidth, height: halfHeight };
    case 'top-right':
      return { x: right, y: 0, width: halfWidth, height: halfHeight };
    case 'bottom-left':
      return { x: 0, y: bottom, width: halfWidth, height: halfHeight };
    case 'bottom-right':
      return { x: right, y: bottom, width: halfWidth, height: halfHeight };
  }
};
