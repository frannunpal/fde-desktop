// Test utilities
export { makeWindow } from './Utils/makeWindow';
export { makeWindowInput } from './Utils/makeWindowInput';
export { createMockWindowEntity } from './Utils/makeWindowEntity';
export {
  TEST_TIMESTAMPS,
  createTimestamps,
  createMockFileNode,
  createMockFolderNode,
  createTestIcon,
} from './Utils/testFactories';
export {
  setTestState,
  createTestFileState,
  createTestFolderState,
  createDefaultTestState,
} from './Utils/testHelpers';
export { resetDesktopStore } from './Utils/resetDesktopStore';
export { setupDesktopTest, setupDesktopTestWithStore } from './Utils/setupDesktopTest';
export { renderWithMantine } from './Utils/renderWithMantine';
export { renderApp } from './Utils/renderApp';
export { default as AppWithPickerOpen } from './Utils/AppWithPickerOpen';
export {
  closeDefaultWelcomeWindow,
  closeDefaultPdfWindow,
  closeAllWindows,
} from './Utils/windowHelpers';
export {
  openLauncher,
  closeLauncher,
  openAppFromLauncher,
  searchInLauncher,
  clearLauncherSearch,
  getVisibleAppsInLauncher,
} from './Utils/launcherHelpers';

// Re-export testUtils factories
export {
  TEST_TIMESTAMPS as TEST_TIMESTAMPS_FROM_TESTUTILS,
  createBasicFsNodes,
  createNestedFsNodes,
  createImageFsNodes,
  createDocumentFsNodes,
  createFullFsNodes,
} from './testUtils';

// Types
export type {
  TestDesktopState,
  CreateTestFileStateOptions,
  CreateTestFolderStateOptions,
} from './Types/testTypes';
