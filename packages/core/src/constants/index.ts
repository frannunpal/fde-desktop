// Moved to packages/core
export {
  CORE_APPS,
  CORE_APP_IDS,
  DEFAULT_WINDOW_DIMENSIONS,
  FilesApp,
  SettingsApp,
  NotepadApp,
  ImageViewerApp,
  PdfApp,
  UploaderApp,
  MenuEditApp,
  DeviceInfoApp,
  CalendarApp,
} from './coreApps';
export type { AppEntry } from '../interfaces/IAppEntry';

// Moved to packages/core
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

// Moved to packages/core
export {
  ICON_COLUMN_WIDTH,
  ICON_ROW_HEIGHT,
  ICON_MARGIN,
  DEFAULT_VIEWPORT_WIDTH,
  DEFAULT_VIEWPORT_HEIGHT,
  TASKBAR_HEIGHT,
} from './layout';

// Moved to packages/core
export { BREAKPOINTS } from './breakpoints';
export type { Breakpoint } from './breakpoints';

// Moved to packages/core
export { APP_IDS, APP_ID_TO_TRANSLATION_KEY, DESKTOP_APPS } from './appIds';
export type { AppId } from './appIds';

// Moved to packages/core
export {
  EXTRA_APPS,
  EXTRA_APP_IDS,
  WelcomeApp,
  StorybookApp,
  LinkedinApp,
  GithubApp,
  TerminalApp,
  CodeServerApp,
  DosEmulatorApp,
  DoomApp,
} from './extraApps';

// Moved to packages/core
export { AVAILABLE_FONTS, FONT_STACKS, GOOGLE_FONTS_HREF } from './Fonts';

// Moved to packages/core
export { PRESET_COLORS } from './Colors';

// Moved to packages/core
export { DEFAULT_THEME_COLORS } from './Theme';

// Moved to packages/core
export { PRESET_ICONS } from './Icons';

// Moved to packages/core
export {
  CUSTOM_APPS_FOLDER_ID,
  DEFAULT_LAUNCHER_FOLDERS,
  PREDEFINED_LAUNCHER_FOLDERS,
} from './launcherFolders';

// Moved to packages/core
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

// Moved to packages/core
export { APPS, DESKTOP_APPS_ORDER, registerCustomApps, registerDesktopApps } from './apps';
