export { ThemeProvider } from './Theme/ThemeProvider';
export type { ThemeProviderProps } from './Theme/ThemeProvider';
export { useTheme, useThemeContext } from './Theme/useTheme';
export { DEFAULT_FDE_THEME } from './Theme/defaultTheme';

export { FdeProvider } from './FdeProvider/FdeProvider';
export type { FdeProviderProps } from './FdeProvider/FdeProvider';
export type { FdeContextValue } from './FdeProvider/FdeContext';
export { useFdeContext } from './FdeProvider/useFdeContext';
export { FdeDesktop } from './FdeDesktop/FdeDesktop';
export type { FdeDesktopProps } from './FdeDesktop/FdeDesktop';

export { default as Window } from './Window/Window';
export { AppReadyProvider } from './Window/AppReadyContext';
export { useAppReady } from './Window/useAppReady';
export type { AppReadyContextValue } from './Window/useAppReady';
export {
  initRegistry,
  initCoreRegistry,
  getAppComponent,
  getMenuBarBuilder,
  getMenuBarComponent,
  isLazyApp,
  getAppName,
  registerComponents,
  CORE_REGISTRY,
} from './Window/helperRegistry';
export type { AppComponent, AppRegistryEntry } from './Window/helperRegistry';

export {
  FilesAppLazy,
  NotesAppLazy,
  ImageViewerAppLazy,
  PdfAppLazy,
  MenuEditAppLazy,
  UploaderAppLazy,
  SettingsAppLazy,
  DeviceInfoAppLazy,
  CalendarAppLazy,
  WikiAppLazy,
  CreateItemAppLazy,
  NotesMenuBarLazy,
  MenuEditMenuBarLazy,
  SettingsMenuBarLazy,
  PdfMenuBarLazy,
  ImageViewerMenuBarLazy,
} from './Window/lazyApps';

export { default as AppMenuBar } from './AppMenuBar/AppMenuBar';

export { default as Taskbar } from './Taskbar';
export { default as Launcher } from './Launcher';
export { default as TaskbarContextMenu } from './TaskbarContextMenu';
export { default as Desktop } from './Desktop';
export type { DesktopProps } from './Desktop/Desktop';
export { default as DesktopIcon } from './DesktopIcon';
export { default as LanguageSelector } from './Taskbar/LanguageSelector';
export { default as DynamicMenuBarRenderer } from './Window/DynamicMenuBarRenderer';

// ContextMenu
export { default as ContextMenu } from './ContextMenu/ContextMenu';
export { default as CreateItemContextMenu } from './ContextMenu/CreateItemContextMenu';

// OnboardingTour
export { OnboardingTourRenderer } from './OnboardingTour';
export type { OnboardingTourRendererProps } from './OnboardingTour';

// Apps — only export types, menus, and non-lazy apps
// Lazy-loaded apps are available via *Lazy exports above
export {
  StorybookApp,
  TerminalApp,
  CodeServerApp,
  TerminalMenuBar,
  SETTINGS_SECTIONS,
} from './Apps';
export type { SettingsSection } from './Apps';

// Shared
export {
  AppIcon,
  VscIcon,
  UnicodeAnimation,
  AppLoading,
  LanguageFlag,
  CollapsibleSection,
  ContextMenuAnchor,
  FileIcon,
  DirtyIndicator,
  AppEmptyState,
  ColorPicker,
  DownloadProgress,
  FilePickerApp,
  FilePickerModal,
  FolderPicker,
  IconColorPicker,
  SettingsSection as SettingsSectionComponent,
  ExternalLinkApp,
} from './Shared';
export type { AppLoadingProps } from './Shared';

// CustomAppLoader
export {
  CustomAppLoader,
  CustomAppLoadingScreen,
  CustomAppOffline,
  CustomAppNotSupported,
} from './Shared/CustomAppLoader';

// Hooks re-exports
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
export {
  WindowButtonRegistryProvider,
  useWindowButtonRegistry,
} from '../hooks/useWindowButtonRegistry';

export { useApplyFont } from '../hooks/useApplyFont';
export { useAppUpdate } from '../hooks/useAppUpdate';
export { useContextMenu } from '../hooks/useContextMenu';
export { DragDropProvider, useDroppableArea, useDraggableItem } from '../hooks/useDragDrop';
export { useFontDownload } from '../hooks/useFontDownload';
export { useIsDirty } from '../hooks/useIsDirty';
export { useLanguageSync } from '../hooks/useLanguageSync';
export { useUnicodeAnimation, useUnicodeAnimationElement } from '../hooks/useUnicodeAnimation';
export type { BrailleSpinnerName } from '../hooks/useUnicodeAnimation';
