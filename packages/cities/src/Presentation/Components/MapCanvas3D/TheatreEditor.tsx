/**
 * TheatreEditor - Theatre.js visual editor integration (dev-only)
 *
 * Exports:
 *  - TheatreEditorProvider    — controls UI visibility (render OUTSIDE Canvas)
 *  - TheatreEditorSheetProvider — provides R3F context (render INSIDE Canvas)
 *  - useTheatreValues         — returns live-edited lighting values when editor is active
 *
 * Theatre.js v0.7 API used:
 *  - @theatre/studio         — must be initialized before getProject() in dev
 *  - getProject / sheet.object / types  from '@theatre/core'
 *  - obj.value               — synchronous snapshot of current prop values
 *  - obj.onValuesChange(cb)  — subscribe to all prop changes (high-level API)
 *  - studio.transaction(api)  — update prop values programmatically
 *  - studio.ui.hide/restore  — control UI panel visibility
 *  - SheetProvider           — context for r3f editables (@theatre/r3f)
 *
 * Synchronization (bidirectional):
 *  - Theatre → Store: onValuesChange updates Zustand store
 *  - Store → Theatre: studio.transaction() updates Theatre props
 *  - Store is the single source of truth
 *
 * Guards:
 *  - Only active when `import.meta.env.DEV` is true AND `showTheatreEditor` is true
 *  - Vitest aliases @theatre/core, @theatre/r3f, @theatre/studio to lightweight
 *    mocks so this file can be imported in tests without DOM/localStorage side effects
 */

import { type FC, type ReactNode, useState, useEffect, useRef, useMemo } from 'react';
import { SheetProvider } from '@theatre/r3f';
import type { ISheet } from '@theatre/core';
import { getProject } from '@theatre/core';
import studioModule from '@theatre/studio';
import extension from '@theatre/r3f/dist/extension';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useShallow } from 'zustand/react/shallow';
import {
  type TheatreValues,
  THEATRE_PROPERTIES,
  generateTheatreObjectConfig,
  valuesAreEqual,
  THEATRE_PROPERTY_KEYS,
  buildTheatreValues,
} from './theatreSchema';

export type { TheatreValues } from './theatreSchema';

const studio = (studioModule as any).default || studioModule;

const isDev = import.meta.env.DEV;

let cachedSheet: ISheet | null = null;
let studioInitialized = false;
let theatreObj: any = null;
let theatreObjSubscription: (() => void) | null = null;

function getSheet(): ISheet {
  if (cachedSheet) return cachedSheet;

  studio.initialize();
  studio.extend(extension);

  const project = getProject('Cities Editor');
  cachedSheet = project.sheet('Scene');

  return cachedSheet;
}

// ---------------------------------------------------------------------------
// TheatreEditorProvider - Controls UI visibility (render OUTSIDE Canvas)
// ---------------------------------------------------------------------------

/**
 * Controls Theatre.js UI panel visibility based on showTheatreEditor state.
 * This component should be rendered OUTSIDE the Canvas component.
 * It does NOT render any children - it only controls the Theatre.js UI panel.
 */
export const TheatreEditorProvider: FC = () => {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);

  // Initialize studio once
  useEffect(() => {
    if (!isDev) return;
    if (studioInitialized) return;
    studioInitialized = true;
    getSheet();
  }, []);

  // Control UI panel visibility
  useEffect(() => {
    if (!isDev || !studioInitialized) return;

    if (showTheatreEditor) {
      studio.ui.restore();
    } else {
      studio.ui.hide();
    }
  }, [showTheatreEditor]);

  return null;
};

// ---------------------------------------------------------------------------
// TheatreEditorSheetProvider - Provides R3F context (render INSIDE Canvas)
// ---------------------------------------------------------------------------

export interface TheatreEditorSheetProviderProps {
  children: ReactNode;
}

/**
 * Provides SheetProvider context for R3F Theatre components.
 * This component MUST be rendered INSIDE the R3F Canvas component.
 */
export const TheatreEditorSheetProvider: FC<TheatreEditorSheetProviderProps> = ({ children }) => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isDev) return;
    getSheet();
    setReady(true);
  }, []);

  if (!ready || !cachedSheet) return <>{children}</>;

  return <SheetProvider sheet={cachedSheet}>{children}</SheetProvider>;
};

// ---------------------------------------------------------------------------
// useTheatreValues
// ---------------------------------------------------------------------------

/**
 * Returns live-edited Theatre.js values when the editor is active, otherwise null.
 *
 * Bidirectional synchronization:
 * - Theatre → Store: onValuesChange updates Zustand store via schema setters
 * - Store → Theatre: studio.transaction() with api.set() updates Theatre props
 * - Loop prevention: useRef tracks origin of changes, value comparison prevents unnecessary syncs
 * - Returns store values directly (store is source of truth)
 */
export function useTheatreValues(): TheatreValues | null {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);

  const storeSnapshot = useCitiesStore(
    useShallow(
      s =>
        Object.fromEntries(THEATRE_PROPERTY_KEYS.map(key => [key, s[key]])) as Record<
          string,
          number
        >,
    ),
  );

  const currentValues = useMemo(() => buildTheatreValues(storeSnapshot), [storeSnapshot]);

  const isUpdatingFromTheatreRef = useRef(false);
  const prevValuesRef = useRef<TheatreValues | null>(null);

  useEffect(() => {
    if (!isDev || !showTheatreEditor) return;
    if (theatreObj) return;

    const sheet = getSheet();

    theatreObj = (sheet as any).object(
      'Lighting & Scene',
      generateTheatreObjectConfig(currentValues),
      { reconfigure: true },
    );

    theatreObjSubscription = theatreObj.onValuesChange((newValues: TheatreValues) => {
      isUpdatingFromTheatreRef.current = true;

      const store = useCitiesStore.getState() as unknown as Record<string, (v: number) => void>;
      for (const key of THEATRE_PROPERTY_KEYS) {
        const setterName = THEATRE_PROPERTIES[key].storeSetter;
        store[setterName](newValues[key]);
      }

      requestAnimationFrame(() => {
        isUpdatingFromTheatreRef.current = false;
      });
    });

    return () => {
      if (theatreObjSubscription) {
        theatreObjSubscription();
        theatreObjSubscription = null;
      }
    };
  }, [showTheatreEditor]);

  useEffect(() => {
    if (!theatreObj || !isDev || !showTheatreEditor) return;
    if (isUpdatingFromTheatreRef.current) return;

    if (prevValuesRef.current && valuesAreEqual(prevValuesRef.current, currentValues)) return;

    prevValuesRef.current = currentValues;

    studio.transaction((api: { set: (pointer: unknown, value: unknown) => void }) => {
      for (const key of THEATRE_PROPERTY_KEYS) {
        api.set(theatreObj.props[key], currentValues[key]);
      }
    });
  }, [showTheatreEditor, currentValues]);

  if (!showTheatreEditor) return null;

  return currentValues;
}
