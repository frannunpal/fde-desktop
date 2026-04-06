// Re-export test utilities
export {
  TEST_TIMESTAMPS,
  makeWindow,
  createBasicFsNodes,
  createNestedFsNodes,
  createImageFsNodes,
  createDocumentFsNodes,
  createFullFsNodes,
} from './testUtils';

// Re-export test components
export { AppWithPickerOpen, type AppWithPickerOpenProps } from './TestComponents';

// Re-export from Utils for backward compatibility
export { createMockWindowEntity } from './Utils/makeWindowEntity';
export { makeWindowInput } from './Utils/makeWindowInput';
export { createLocalStorageMock } from './__mocks__/localStorage.mock';
