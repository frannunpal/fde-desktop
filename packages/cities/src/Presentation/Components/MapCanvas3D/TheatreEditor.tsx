/**
 * TheatreEditor - Theatre.js visual editor integration (dev-only)
 *
 * Exports:
 *  - TheatreEditorProvider  — wraps the Canvas subtree with SheetProvider
 *  - useTheatreValues       — returns live-edited lighting values when editor is active,
 *                             null otherwise (consumers fall back to store/hardcoded values)
 *
 * Theatre.js v0.7 API used:
 *  - @theatre/studio         — must be initialized before getProject() in dev
 *  - getProject / sheet.object / types  from @theatre/core
 *  - obj.value               — synchronous snapshot of current prop values
 *  - obj.onValuesChange(cb)  — subscribe to all prop changes (high-level API)
 *  - SheetProvider           — context for r3f editables (@theatre/r3f)
 *
 * Guards:
 *  - Only active when `import.meta.env.DEV` is true AND `active` prop is true
 *  - Vitest aliases @theatre/core, @theatre/r3f, @theatre/studio to lightweight
 *    mocks so this file can be imported in tests without DOM/localStorage side effects
 */

import { type FC, type ReactNode, useState, useEffect } from 'react';
import { SheetProvider } from '@theatre/r3f';
import type { ISheet } from '@theatre/core';
import { getProject, types } from '@theatre/core';
import studioModule from '@theatre/studio';
import extension from '@theatre/r3f/dist/extension';

// Handle CJS/ESM interop: Vite may return module object or default export
const studio = (studioModule as any).default || studioModule;

// ---------------------------------------------------------------------------
// Lazy initialization — studio/project/sheet created when first needed
// ---------------------------------------------------------------------------

const isDev = import.meta.env.DEV;

let cachedSheet: ISheet | null = null;

function getSheet(): ISheet {
  if (cachedSheet) return cachedSheet;

  // Studio must be initialized before getProject so it can own the state.
  // Calling initialize() multiple times is a no-op (idempotent).
  studio.initialize();
  studio.extend(extension);

  const project = getProject('Cities Editor');
  cachedSheet = project.sheet('Scene');

  return cachedSheet;
}

// ---------------------------------------------------------------------------
// TheatreEditorProvider
// ---------------------------------------------------------------------------

export interface TheatreEditorProviderProps {
  active: boolean;
  children: ReactNode;
}

const TheatreEditorActive: FC<{ children: ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isDev) return;
    getSheet();
    setReady(true);
  }, []);

  if (!ready || !cachedSheet) return <>{children}</>;

  return <SheetProvider sheet={cachedSheet}>{children}</SheetProvider>;
};

export const TheatreEditorProvider: FC<TheatreEditorProviderProps> = ({ active, children }) => {
  if (!isDev || !active) return <>{children}</>;
  return <TheatreEditorActive>{children}</TheatreEditorActive>;
};

// ---------------------------------------------------------------------------
// useTheatreValues
// ---------------------------------------------------------------------------

export interface TheatreValues {
  ambientIntensity: number;
  directionalIntensity: number;
  sunAngle: number;
  sunElevation: number;
}

// Singleton Theatre object
let theatreObj: any = null;

/**
 * Returns live-edited Theatre.js values when the editor is active, otherwise null.
 */
export function useTheatreValues(
  storeSunAngle: number,
  storeSunElevation: number,
): TheatreValues | null {
  const [values, setValues] = useState<TheatreValues | null>(null);

  useEffect(() => {
    if (!isDev) return;

    const sheet = getSheet();

    // Create or reconfigure the Theatre object
    // Using reconfigure: true allows calling sheet.object multiple times
    theatreObj = sheet.object('Lighting & Scene', {
      sunAngle: types.number(storeSunAngle, { range: [0, 360] }),
      sunElevation: types.number(storeSunElevation, { range: [0, 90] }),
      ambientIntensity: types.number(0.6, { range: [0, 3] }),
      directionalIntensity: types.number(0.8, { range: [0, 3] }),
    });

    setValues(theatreObj.value as TheatreValues);

    const unsub = theatreObj.onValuesChange((newValues: TheatreValues) => {
      setValues(newValues);
    });

    return unsub;
  }, [storeSunAngle, storeSunElevation]);

  return values;
}
