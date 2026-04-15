/**
 * Mock for @theatre/studio — used in Vitest to avoid heavy DOM/localStorage deps.
 * initialize(), extend(), transaction(), and ui methods are no-ops in the test environment.
 */

const studio = {
  initialize: (_config?: Record<string, unknown>) => {},
  extend: (_extension: unknown) => {},
  transaction: (fn: (api: { set: (pointer: unknown, value: unknown) => void }) => void) => {
    fn({ set: () => {} });
  },
  ui: {
    hide: () => {},
    restore: () => {},
    isHidden: false,
    renderToolset: () => () => {},
  },
};

export default studio;
