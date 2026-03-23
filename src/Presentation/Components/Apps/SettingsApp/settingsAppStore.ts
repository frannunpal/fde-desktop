import { createDirtyStateStore } from '@/Presentation/Store/factories/createWindowStateStore';

/**
 * Store for Settings app window state.
 * Uses the shared dirty state factory for window-scoped isDirty tracking.
 */
export const useSettingsAppStore = createDirtyStateStore();

export const useIsDirty = (windowId: string) =>
  useSettingsAppStore(s => s.states[windowId]?.isDirty ?? false);
