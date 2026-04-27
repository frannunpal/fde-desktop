/**
 * Utilities Index
 *
 * Organized exports for all utility functions.
 * Grouped by category for easy discovery.
 */

// ============================================================================
// FILESYSTEM UTILITIES
// ============================================================================

/** Hash computation for file content */
export { hashBlob } from './hashBlob';

/** Resolve file content for preview/editing */
export { resolveFileContent } from './resolveFileContent';

/** Get file extension from filename */
export { getFileExtension } from './getFileExtension';

/** Get MIME type from file extension */
export { getMimeTypeFromExtension } from './getMimeTypeFromExtension';

/** Map MIME types to app IDs */
export {
  getAppIdForMime,
  registerAppFileHandler,
  IMAGE_MIME_TYPES,
  TEXT_MIME_TYPES,
} from './getAppIdForMime';
export type { AppFileHandler } from './getAppIdForMime';

/** Clear browser data (cache, storage, etc.) */
export { clearBrowserData } from './clearBrowserData';
export type { ClearBrowserDataOptions } from './clearBrowserData';

/** Docker workspace reset utility */
export { resetDockerWorkspace } from './resetDockerWorkspace';

/** Wait for Docker container to be ready */
export { waitForContainer } from './waitForContainer';

// ============================================================================
// FORMATTING UTILITIES
// ============================================================================

/** Format bytes to human-readable string */
export { formatBytes } from './formatBytes';

/** Sort filesystem nodes */
export {
  sortNodes,
  sortDesktopIcons,
  sortDesktopIconsByMode,
  sortNodesByMode,
  SortOptions,
} from './sortNodes';
export type { SortOption } from './sortNodes';

// ============================================================================
// URL/PATH UTILITIES
// ============================================================================

/** Base URL resolution for API requests */
export { getBaseUrl, resolveUrl, setTestBaseUrl, resetBaseUrlCache } from './getBaseUrl';

/** Build breadcrumbs from path */
export { buildBreadcrumbs, buildPath } from './buildBreadcrumbs';
export type { Breadcrumb } from './buildBreadcrumbs';

// ============================================================================
// RUNTIME UTILITIES
// ============================================================================

/** Runtime environment detection */
export { getRuntime, isDocker, isBrowser, isElectron, isDev } from './getRuntime';

// ============================================================================
// GRADIENT UTILITIES
// ============================================================================

/** Gradient CSS building and parsing */
export {
  buildGradientCSS,
  parseGradientCSS,
  validateGradientConfig,
  getWallpaperBackgroundStyle,
  isCSSGradient,
  type GradientType,
  type GradientColor,
  type GradientConfig,
  type GradientPreset,
} from './gradient';

/** Gradient presets */
export {
  GRADIENT_PRESETS,
  getPresets,
  SUNSET_CONFIG,
} from '../components/Shared/GradientPicker/gradientPresets';

// ============================================================================
// IMAGE/NOISE UTILITIES
// ============================================================================

/** Create noise texture data URL */
export { createNoiseDataUrl } from './createNoise';

/** Get four random colors for empty states */
export { getFourRandomColors } from './getFourRandomColors';

// ============================================================================
// ID GENERATION UTILITIES
// ============================================================================

/** UUID generation */
export { generateUUID, uuidv4 } from './uuid';

// ============================================================================
// VERSION UTILITIES
// ============================================================================

/** Check if version is newer */
export { isNewerVersion } from './isNewerVersion';
