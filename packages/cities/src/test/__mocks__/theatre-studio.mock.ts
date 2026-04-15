/**
 * Mock for @theatre/studio — used in Vitest to avoid heavy DOM/localStorage deps.
 * initialize() is a no-op in the test environment.
 */

const studio = {
  initialize: (_config?: Record<string, unknown>) => {},
};

export default studio;
