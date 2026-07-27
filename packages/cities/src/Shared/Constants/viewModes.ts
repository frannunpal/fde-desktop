/**
 * View modes for the cities app
 *
 * - '2d' → MapCanvas (canvas 2D)
 * - '3d' → Three3DWrapper / ThreeScene3D (three.js)
 */
export type ViewMode = '2d' | '3d' | '3d-three' | '3d-sun';

export interface ViewModeOption {
  value: ViewMode;
  label: string;
}

export const VIEW_MODES: ViewModeOption[] = [
  { value: '3d', label: '🏙️ 3D' },
  { value: '2d', label: '🗺️ 2D' },
];
