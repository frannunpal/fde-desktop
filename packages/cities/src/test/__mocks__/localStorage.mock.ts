/**
 * LocalStorage mock for Bun tests
 *
 * Provides a localStorage-compatible mock that works in Node.js/Bun test environments.
 */

export const createLocalStorageMock = (): Storage => {
  let store: Record<string, string> = {};

  const mock = {
    get length() {
      return Object.keys(store).length;
    },
    key: (index: number) => {
      const keys = Object.keys(store);
      return keys[index] ?? null;
    },
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };

  return mock as unknown as Storage;
};
