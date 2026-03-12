import { vi } from 'vitest';

export const createMockFn = <T extends (...args: unknown[]) => unknown>(implementation?: T) =>
  vi.fn(implementation);

export const createAsyncMock = <T>(resolvedValue: T) => vi.fn().mockResolvedValue(resolvedValue);

export const createRejectedMock = <E extends Error>(error: E) => vi.fn().mockRejectedValue(error);

export const createObjectMock = <T extends object>(
  obj: T,
): { [K in keyof T]: ReturnType<typeof vi.fn> } => {
  const mock = {} as { [K in keyof T]: ReturnType<typeof vi.fn> };
  for (const key in obj) {
    mock[key] = typeof obj[key] === 'function' ? vi.fn() : vi.fn(() => obj[key]);
  }
  return mock;
};

export const createMockStore = <T extends object>(initialState: T) => {
  let state = { ...initialState };
  return {
    getState: () => state,
    setState: (newState: Partial<T>) => {
      state = { ...state, ...newState };
    },
    reset: () => {
      state = { ...initialState };
    },
  };
};

export const createMockFetch = (responseData: unknown, ok = true) =>
  vi.fn().mockResolvedValue({
    ok,
    json: () => Promise.resolve(responseData),
    text: () => Promise.resolve(JSON.stringify(responseData)),
  });
