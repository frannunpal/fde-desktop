export { WindowManagerAdapter } from './adapters/WindowManagerAdapter';
export { DefaultThemeProvider } from './adapters/DefaultThemeProvider';
export { toMantineTheme } from './adapters/MantineThemeAdapter';
export { IndexedDBFileSystem } from './adapters/IndexedDBFileSystem';
export { DockerFileSystemAdapter, setApiBaseUrl } from './adapters/DockerFileSystemAdapter';
export { initializeFdeApi, getFdeApi, isFdeApiInitialized } from './adapters/FdeApiAdapter';

export { prefetchApps } from './prefetchApps';
export { migrateStorage } from './Migration/migrateStorage';
export { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } from './i18nConstants';
export type { SupportedLanguage } from './i18nConstants';
