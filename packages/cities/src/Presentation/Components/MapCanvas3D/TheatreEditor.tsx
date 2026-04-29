/**
 * TheatreEditor - Theatre.js visual editor integration (dev-only)
 *
 * Exports:
 *  - TheatreEditorProvider    — opens/closes the 'cities-devtools' desktop window (OUTSIDE Canvas)
 *  - TheatreEditorSheetProvider — provides R3F context (render INSIDE Canvas)
 *  - useTheatreValues         — returns live-edited values when editor is active
 *
 * Theatre.js v0.7 API used:
 *  - @theatre/studio         — must be initialized before getProject() in dev
 *  - getProject / sheet.object / types  from '@theatre/core'
 *  - obj.value               — synchronous snapshot of current prop values
 *  - obj.onValuesChange(cb)  — subscribe to all prop changes (high-level API)
 *  - studio.transaction(api)  — update prop values programmatically
 *  - studio.ui.hide()        — always hidden; we use our own DevToolsWindowApp
 *  - SheetProvider           — context for r3f editables (@theatre/r3f)
 *
 * DevTools window (cities-devtools):
 *  - Registered as a desktop app in registerCitiesApp.ts
 *  - Opened programmatically by TheatreEditorProvider via useOpenApp
 *  - Two-column layout: HierarchyPanel (left) + PropertiesPanel / TheatrePropertiesPanel (right)
 *
 * Object layout (one per group — Theatre sync still active):
 *  - "Lighting"       — sunAngle, sunElevation, ambientIntensity, directionalIntensity
 *  - "Sky"            — turbidity, rayleigh, mieCoefficient, mieDirectionalG
 *  - "Z Layers"       — ground, parks, sea, river, minor/major/main roads, buildings
 *  - "Roads"          — widths for main, major, minor
 *  - "Materials"      — roughness/metalness per surface
 *  - "Camera"         — fov, near, far, orbit distances
 *  - "Environment"    — HDR preset index
 *  - "Post-processing" — fog, tone mapping, vignette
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
  type TheatrePropertyConfig,
  type TheatreGroupName,
  THEATRE_GROUP_NAMES,
  THEATRE_GROUPS,
  THEATRE_PROPERTY_KEYS,
  generateGroupConfig,
  valuesAreEqual,
  buildTheatreValues,
} from './theatreSchema';
import { SceneDebuggerScanner } from './SceneDebugger/SceneDebuggerScanner';
import { BoundingBoxHelper } from './SceneDebugger/BoundingBoxHelper';

export type { TheatreValues } from './theatreSchema';

const studio = (studioModule as any).default || studioModule;

const isDev = import.meta.env.DEV;

let cachedSheet: ISheet | null = null;
let studioInitialized = false;

const theatreObjs: Partial<Record<TheatreGroupName, any>> = {};
const theatreObjSubscriptions: Partial<Record<TheatreGroupName, () => void>> = {};

function getSheet(): ISheet {
  if (cachedSheet) return cachedSheet;

  studio.initialize();
  studio.extend(extension);

  const project = getProject('Cities Editor');
  cachedSheet = project.sheet('Scene');

  return cachedSheet;
}

// ---------------------------------------------------------------------------
// TheatreEditorProvider - Opens/closes the cities-devtools desktop window
// ---------------------------------------------------------------------------

/**
 * Opens the 'cities-devtools' desktop window when showTheatreEditor=true.
 * Closes it when showTheatreEditor=false.
 * Theatre Studio native UI is always hidden.
 * This component should be rendered OUTSIDE the Canvas component.
 */
export const TheatreEditorProvider: FC = () => {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);

  useEffect(() => {
    if (!isDev || studioInitialized) return;
    studioInitialized = true;
    getSheet();
  }, []);

  useEffect(() => {
    if (!isDev || !studioInitialized) return;
    // Theatre Studio native UI is always hidden — we render our own inline inspector
    studio.ui.hide();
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
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);

  useEffect(() => {
    if (!isDev) return;
    getSheet();
    setReady(true);
  }, []);

  const content = (
    <>
      {children}
      {isDev && showTheatreEditor && (
        <>
          <SceneDebuggerScanner />
          <BoundingBoxHelper />
        </>
      )}
    </>
  );

  if (!ready || !cachedSheet) return content;

  return <SheetProvider sheet={cachedSheet}>{content}</SheetProvider>;
};

// ---------------------------------------------------------------------------
// useTheatreValues
// ---------------------------------------------------------------------------

/**
 * Returns live-edited Theatre.js values when the editor is active, otherwise null.
 *
 * Creates one Theatre object per group so the panel shows them as separate rows.
 * All objects share the same Sheet so keyframes are synchronized.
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

    const sheet = getSheet();

    for (const groupName of THEATRE_GROUP_NAMES) {
      if (theatreObjs[groupName]) continue;

      theatreObjs[groupName] = (sheet as any).object(
        groupName,
        generateGroupConfig(groupName, currentValues),
        { reconfigure: true },
      );

      theatreObjSubscriptions[groupName] = theatreObjs[groupName].onValuesChange(
        (newGroupValues: Partial<TheatreValues>) => {
          isUpdatingFromTheatreRef.current = true;

          const store = useCitiesStore.getState() as unknown as Record<string, (v: number) => void>;
          const groupProps = THEATRE_GROUPS[groupName] as Record<string, TheatrePropertyConfig>;
          for (const key of Object.keys(groupProps)) {
            const value = (newGroupValues as Record<string, number>)[key];
            if (value !== undefined) store[groupProps[key].storeSetter](value);
          }

          requestAnimationFrame(() => {
            isUpdatingFromTheatreRef.current = false;
          });
        },
      );
    }

    return () => {
      for (const groupName of THEATRE_GROUP_NAMES) {
        theatreObjSubscriptions[groupName]?.();
        delete theatreObjSubscriptions[groupName];
        delete theatreObjs[groupName];
      }
    };
  }, [showTheatreEditor]);

  // Store → Theatre sync
  useEffect(() => {
    if (!isDev || !showTheatreEditor) return;
    if (isUpdatingFromTheatreRef.current) return;
    if (prevValuesRef.current && valuesAreEqual(prevValuesRef.current, currentValues)) return;

    prevValuesRef.current = currentValues;

    studio.transaction((api: { set: (pointer: unknown, value: unknown) => void }) => {
      for (const groupName of THEATRE_GROUP_NAMES) {
        const obj = theatreObjs[groupName];
        if (!obj) continue;
        for (const key of Object.keys(THEATRE_GROUPS[groupName]) as (keyof TheatreValues)[]) {
          api.set(obj.props[key], currentValues[key]);
        }
      }
    });
  }, [showTheatreEditor, currentValues]);

  if (!showTheatreEditor) return null;

  return currentValues;
}

// ---------------------------------------------------------------------------
// SceneDebugger — re-exports (dev-only scene debugging tools)
//
// Components:
//  - SceneDebuggerScanner  — render INSIDE Canvas, scans scene tree
//  - SceneDebuggerPanel    — legacy composed view
//  - HierarchyPanel        — left column
//  - PropertiesPanel       — right column
//  - BoundingBoxHelper     — render INSIDE Canvas, shows bounding box
// ---------------------------------------------------------------------------

export { SceneDebuggerScanner } from './SceneDebugger/SceneDebuggerScanner';
export {
  SceneDebuggerPanel,
  HierarchyPanel,
  PropertiesPanel,
} from './SceneDebugger/SceneDebuggerPanel';
export { BoundingBoxHelper } from './SceneDebugger/BoundingBoxHelper';

export {
  useSceneDebugStore,
  type SceneTreeNode,
  type SceneTreeMap,
  type SceneDebugState,
  type SceneDebugActions,
  getSelectedNode,
  isNodeExpanded,
  getNodeChildrenIds,
  getFilteredRootNodeIds,
} from './SceneDebugger/sceneDebugStore';
