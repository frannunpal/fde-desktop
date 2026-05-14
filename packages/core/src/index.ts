import '@mantine/core/styles.css';
import '@mantine/charts/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/tiptap/styles.css';
import '@gfazioli/mantine-depth-select/styles.css';
import '@gfazioli/mantine-onboarding-tour/styles.css';
import './styles/variables.css';

// Apps

// Components
export * from './components';

// Stores
export * from './stores';

// Hooks
export * from './hooks';

// Types
export * from './types';

// Interfaces (excluding types duplicated in components)
export {
  // Keep all except AppComponent which is also in components
  type AppEntry,
  type WindowContentProps,
  type MenuBarBuilder,
  type MenuBarComponentProps,
  type MenuBarComponent,
  type AppRegistration,
  type WindowEntity,
  type AppMenuElement,
  type MenuItem,
  type FileSystemNode,
  type FileNode,
  type FolderNode,
  type IFileSystem,
  type FsManifest,
  type FsManifestFile,
  type DesktopIconEntity,
  type MenuPosition,
  type CreateFolderOptions,
  type DesktopState,
  type NotificationItem,
  type ClipboardState,
  type ClipboardAction,
  type DesktopSortMode,
  type CustomAppState,
  type MountedAppState,
  type ISettingsState,
  type CustomThemeColors,
  type SupportedLanguage,
  type IWindowManager,
  type ThemeMode,
  type Theme,
  type WindowTheme,
  type TaskbarTheme,
  type DesktopTheme,
  type FdeTheme,
  type PartialFdeTheme,
  type IThemeProvider,
  type FdeSkin,
  type WindowControlProps,
  type MaximizeControlProps,
  type WindowControlsOverride,
  type WindowProps,
  type DesktopIconProps,
  type DesktopContextMenuProps,
  type LauncherProps,
  type DesktopAreaProps,
  type TaskbarContextMenuProps,
  type FileIconProps,
} from './interfaces';

// Skins
export {
  SKINS_REGISTRY,
  getAllSkins,
  getSkinById,
  defaultSkin,
  draculaSkin,
  nordSkin,
} from './skins';
export { useSkin } from './components/Theme/useSkin';

// Utils
export * from './utils';

// Constants
export * from './constants';

// Domain
export * from './domain';

// Infrastructure
export * from './infrastructure';

// i18n
export { default as i18n } from './i18n/index';

// Re-export QueryClient for consumers who want to provide a custom instance
export { QueryClient } from '@tanstack/react-query';

// Re-export onboarding types for consumers
export type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';

// Server utilities (for Docker deployment) - exclude bun-pty dependencies
// Note: server exports are available via direct import from './server/exports'
// but not re-exported here to avoid bundling bun-pty in browser contexts
// export * from './server/exports';
