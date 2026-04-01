export {
  useDesktopStore,
  fileSystem,
  resetFileSystem,
  resetWindowManager,
} from '@presentation/Store/desktopStore';
export { useSettingsStore } from '@presentation/Store/settingsStore';
export { useCustomAppStore } from '@presentation/Store/customAppStore';
export { useAppTempMemoryStore } from '@presentation/Store/AppTempMemory';

export type { DesktopState, NotificationItem } from '@shared/Interfaces/IDesktopState';
export type { ISettingsState } from '@shared/Interfaces/ISettingsState';
export type { CustomThemeColors } from '@shared/Interfaces/ISettingsState';
export type { CustomAppState, MountedAppState } from '@shared/Interfaces/ICustomAppStore';
