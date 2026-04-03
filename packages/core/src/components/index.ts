// Theme
export { ThemeProvider } from './Theme/ThemeProvider';
export type { ThemeProviderProps } from './Theme/ThemeProvider';
export { useTheme, useThemeContext } from './Theme/useTheme';
export { DEFAULT_FDE_THEME } from './Theme/defaultTheme';

// Context
export { FdeProvider } from './FdeProvider/FdeProvider';
export type { FdeProviderProps } from './FdeProvider/FdeProvider';
export type { FdeContextValue } from './FdeProvider/FdeContext';
export { useFdeContext } from './FdeProvider/useFdeContext';

// Components
export { default as Window } from './Window/Window';
export { AppReadyProvider } from './Window/AppReadyContext';
export { useAppReady } from './Window/useAppReady';
export type { AppReadyContextValue } from './Window/useAppReady';
export {
  initRegistry,
  getAppComponent,
  getMenuBarBuilder,
  getMenuBarComponent,
  isLazyApp,
  getAppName,
  registerComponents,
} from './Window/helperRegistry';
export type { AppComponent, AppRegistryEntry } from './Window/helperRegistry';

export { default as AppMenuBar } from './AppMenuBar/AppMenuBar';

export { default as Taskbar } from './Taskbar';
export { default as Launcher } from './Launcher';
export { default as TaskbarContextMenu } from './TaskbarContextMenu';
// CalendarApp component is exported separately from CalendarApp metadata in ./apps
export { CalendarApp as CalendarAppComponent } from './Apps';

export {
  AppIcon,
  VscIcon,
  AppLoading,
  LanguageFlag,
  CollapsibleSection,
  ContextMenuAnchor,
  FileIcon,
} from './Shared';
export type { AppLoadingProps } from './Shared';
export { default as DirtyIndicator } from './Shared/DirtyIndicator/DirtyIndicator';

// Desktop
export { default as Desktop } from './Desktop';
export type { DesktopProps } from './Desktop/Desktop';

// DesktopIcon
export { default as DesktopIcon } from './DesktopIcon';

// Additional exports needed by src/ re-exports
export { default as LanguageSelector } from './Taskbar/LanguageSelector';
export { default as DynamicMenuBarRenderer } from './Window/DynamicMenuBarRenderer';
export { getCloseInterceptor } from '../hooks/useCloseInterceptor';
export { useAppName } from '../hooks/useAppName';
export { useFolderName } from '../hooks/useFolderName';
export { useClock } from '../hooks/useClock';
export { useAnimationDuration } from '../hooks/useAnimationDuration';
export { useFcIconElement, useFiIconElement, useVscIconElement } from '../hooks/useDynamicIcon';
export type { DownloadState } from '../hooks/useDownload';
export { useTaskbarHeight } from '../hooks/useTaskbarHeight';
export { useTaskbarContextMenu } from '../hooks/useTaskbarContextMenu';
export { useCollapsible } from '../hooks/useCollapsible';
export { useSearchFilter } from '../hooks/useSearchFilter';
export { AppReadyContext } from './Window/useAppReady';
export type { AppReadyContextValue as AppReadyContextValueType } from './Window/useAppReady';

// Hooks (re-exported for convenience)
export {
  WindowButtonRegistryProvider,
  useWindowButtonRegistry,
} from '../hooks/useWindowButtonRegistry';
