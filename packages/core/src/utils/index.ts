export { getRuntime, isDocker, isBrowser, isElectron, isDev } from './getRuntime';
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

export {
  GRADIENT_PRESETS,
  getPresets,
  SUNSET_CONFIG,
} from '../components/Shared/GradientPicker/gradientPresets';
export { generateUUID, uuidv4 } from './uuid';
export { waitForContainer } from './waitForContainer';
export { getBaseUrl, resolveUrl, setTestBaseUrl, resetBaseUrlCache } from './getBaseUrl';
export {
  sortNodes,
  sortDesktopIcons,
  sortDesktopIconsByMode,
  sortNodesByMode,
  SortOptions,
} from './sortNodes';
export type { SortOption } from './sortNodes';
export { formatBytes } from './formatBytes';
export { hashBlob } from './hashBlob';
export {
  getAppIdForMime,
  registerAppFileHandler,
  IMAGE_MIME_TYPES,
  TEXT_MIME_TYPES,
} from './getAppIdForMime';
export type { AppFileHandler } from './getAppIdForMime';
export { getMimeTypeFromExtension } from './getMimeTypeFromExtension';
export { getFileExtension } from './getFileExtension';
export { getFourRandomColors } from './getFourRandomColors';
export { buildBreadcrumbs, buildPath } from './buildBreadcrumbs';
export type { Breadcrumb } from './buildBreadcrumbs';
export { isNewerVersion } from './isNewerVersion';
export { clearBrowserData } from './clearBrowserData';
export type { ClearBrowserDataOptions } from './clearBrowserData';
export { createNoiseDataUrl } from './createNoise';
