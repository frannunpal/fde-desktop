// Theme
export { ThemeProvider, useTheme, useThemeContext } from './Theme/ThemeProvider';
export type { ThemeProviderProps } from './Theme/ThemeProvider';
export { DEFAULT_FDE_THEME } from './Theme/defaultTheme';

// Context
export { FdeProvider, useFdeContext } from './FdeProvider/FdeProvider';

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
} from './Shared';
export type { AppLoadingProps } from './Shared';
export { default as DirtyIndicator } from './Shared/DirtyIndicator/DirtyIndicator';

// Hooks (re-exported for convenience)
export {
  WindowButtonRegistryProvider,
  useWindowButtonRegistry,
} from '../hooks/useWindowButtonRegistry';
