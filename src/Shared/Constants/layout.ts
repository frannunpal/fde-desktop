import { BREAKPOINTS, DEFAULT_VIEWPORT } from './breakpoints';

export { BREAKPOINTS, DEFAULT_VIEWPORT };

// Taskbar constants
export const TASKBAR_HEIGHT = 48;
export const TASKBAR_HEIGHT_WITH_MARGIN = 56; // 48 + 8px padding/gap

// Taskbar position (future: can be 'top' | 'bottom' | 'left' | 'right')
export type TaskbarPosition = 'bottom' | 'top' | 'left' | 'right';
export const TASKBAR_DEFAULT_POSITION: TaskbarPosition = 'bottom';

// Icon grid constants
export const ICON_COLUMN_WIDTH = 80;
export const ICON_ROW_HEIGHT = 80;
export const ICON_MARGIN = 20;

// Default viewport (re-exported from breakpoints for backwards compatibility)
export const DEFAULT_VIEWPORT_WIDTH = DEFAULT_VIEWPORT.WIDTH;
export const DEFAULT_VIEWPORT_HEIGHT = DEFAULT_VIEWPORT.HEIGHT;
