/**
 * Mock for @theatre/core — used in Vitest to avoid DOM/localStorage dependencies.
 * Matches the @theatre/core v0.7 API surface used by TheatreEditor.tsx.
 */

export const getProject = (_name: string) => ({
  sheet: (_sheetName: string) => ({
    object: (_objectName: string, defaults: Record<string, unknown>) => ({
      // .value — synchronous snapshot (plain object, no pointer needed)
      value: defaults,
      // .props — pointer root (not used in tests but part of the interface)
      props: defaults,
      // onValuesChange — high-level subscription API
      onValuesChange: (_cb: (v: unknown) => void) => () => {},
    }),
  }),
});

export const types = {
  number: (v: number, _opts?: unknown) => v,
  string: (v: string, _opts?: unknown) => v,
  boolean: (v: boolean, _opts?: unknown) => v,
  stringLiteral: (v: string, _opts?: unknown) => v,
};

/** Synchronous pointer read — identity fn in tests */
export const val = (v: unknown) => v;

/** Subscribe to pointer changes — no-op in tests */
export const onChange = (_ptr: unknown, _cb: (v: unknown) => void) => () => {};
