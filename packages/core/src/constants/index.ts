export { CORE_APPS, CORE_APP_IDS, DEFAULT_WINDOW_DIMENSIONS, CalendarApp } from './coreApps';
export type { AppEntry } from '../interfaces/IAppEntry';

export {
  ANIMATION_DURATION,
  createEaseIn,
  createEaseOut,
  createWindowVariants,
  createPanelVariants,
  createMinimizeVariant,
  createRestoreVariant,
  createMaximizeTransition,
  EASE_IN,
  EASE_OUT,
  windowVariants,
  panelVariants,
  minimizeVariant,
  restoreVariant,
  openVariants,
  maximizeTransition,
  randomWindowPosition,
  centerWindowPosition,
} from './Animations';

export {
  ICON_COLUMN_WIDTH,
  ICON_ROW_HEIGHT,
  ICON_MARGIN,
  DEFAULT_VIEWPORT_WIDTH,
  DEFAULT_VIEWPORT_HEIGHT,
  TASKBAR_HEIGHT,
} from './layout';

export { BREAKPOINTS } from './breakpoints';
export type { Breakpoint } from './breakpoints';

export { APP_IDS, APP_ID_TO_TRANSLATION_KEY, DESKTOP_APPS } from './appIds';
export type { AppId } from './appIds';

export { AVAILABLE_FONTS, FONT_STACKS, GOOGLE_FONTS_HREF } from './Fonts';

export { PRESET_COLORS } from './Colors';

export { DEFAULT_THEME_COLORS } from './Theme';

export { PRESET_ICONS } from './Icons';

export {
  CUSTOM_APPS_FOLDER_ID,
  DEFAULT_LAUNCHER_FOLDERS,
  PREDEFINED_LAUNCHER_FOLDERS,
} from './launcherFolders';

export {
  fetchAppManifest,
  getCachedManifest,
  clearManifestCache,
  updateManifestCache,
  removeFromManifestCache,
  getCustomApps,
  getCustomAppById,
  isCustomApp,
  convertToAppEntry,
  mergeAppsWithCustomApps,
  syncWithServer,
} from './customApps';
export type { CustomAppManifest, AppsManifest } from './customApps';

export { APPS, DESKTOP_APPS_ORDER, registerCustomApps, registerDesktopApps } from './apps';

export { GITHUB_RELEASES_REPO, GITHUB_LATEST_RELEASE_URL } from './electron';

export { PROFILE, EXPERIENCE, SKILLS, LANGUAGES, TECH_STACK } from './profileData';

export { APP_VERSION, getVersionString, getEnvironment, getReleaseType } from './version';

export { DEFAULT_WALLPAPER_URL, DEFAULT_GRADIENT_CSS } from './wallpaper';
