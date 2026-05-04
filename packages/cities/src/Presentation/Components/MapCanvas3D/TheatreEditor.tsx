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

import { type FC, type ReactNode, useEffect, useRef, useMemo } from 'react';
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
  rgbaToHex,
} from './theatreSchema';
import { SceneDebuggerScanner } from './SceneDebugger/SceneDebuggerScanner';
import { BoundingBoxHelper } from './SceneDebugger/BoundingBoxHelper';
import { useTheatreRender } from '../../Hooks/useTheatreRender';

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
  studio.ui.hide();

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
  useEffect(() => {
    if (!isDev || studioInitialized) return;
    studioInitialized = true;
    // Initialize studio and IMMEDIATELY hide native UI — we use our own inline inspector
    studio.initialize();
    studio.extend(extension);
    studio.ui.hide(); // Hide BEFORE it can render
    const project = getProject('Cities Editor');
    cachedSheet = project.sheet('Scene');
  }, []);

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
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);

  // Update store.render when Theatre is ON
  useTheatreRender();

  // Initialize Theatre synchronously on the first render so the SheetProvider
  // wrapper has stable identity from frame zero — this prevents a remount
  // (which would reset OrbitControls / camera) when the sheet later becomes
  // ready. In production / tests we render children without the provider.
  const sheet = isDev ? getSheet() : null;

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

  if (!sheet) return content;

  return <SheetProvider sheet={sheet}>{content}</SheetProvider>;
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

  // Pull all theatre-managed values from the store, preserving their native types
  // (numbers, booleans, strings). Color fields (fogColor) are stored as hex strings.
  const storeSnapshot = useCitiesStore(
    useShallow(
      s =>
        Object.fromEntries(THEATRE_PROPERTY_KEYS.map(key => [key, s[key as keyof typeof s]])) as Record<
          string,
          string | number
        >,
    ),
  );

  // Build initial theatre values — color fields stored as hex need no conversion here
  // (Theatre's types.rgba() is used in generateGroupConfig, not in this snapshot)
  const currentValues = useMemo(() => buildTheatreValues(storeSnapshot), [storeSnapshot]);

  const isUpdatingFromTheatreRef = useRef(false);
  const prevValuesRef = useRef<TheatreValues | null>(null);

  useEffect(() => {
    if (!isDev || !showTheatreEditor) return;

    const sheet = getSheet();

    for (const groupName of THEATRE_GROUP_NAMES) {
      if (theatreObjs[groupName]) continue;

      if (groupName === 'Debug') {
        // Log Debug group values to help debug boolean issues
        const debugKeys = Object.keys(THEATRE_GROUPS.Debug);
        const debugSnapshot: Record<string, unknown> = {};
        for (const k of debugKeys) {
          debugSnapshot[k] = (currentValues as unknown as Record<string, unknown>)[k];
        }
        console.warn('[Theatre] Creating Debug group with values:', debugSnapshot);
      }

      theatreObjs[groupName] = (sheet as any).object(
        groupName,
        generateGroupConfig(groupName, currentValues),
        { reconfigure: true },
      );

      theatreObjSubscriptions[groupName] = theatreObjs[groupName].onValuesChange(
        (newGroupValues: Partial<TheatreValues>) => {
          isUpdatingFromTheatreRef.current = true;

          const store = useCitiesStore.getState() as unknown as Record<
            string,
            (v: boolean | number | string) => void
          >;
          const groupProps = THEATRE_GROUPS[groupName] as Record<string, TheatrePropertyConfig>;
          for (const key of Object.keys(groupProps)) {
            const cfg = groupProps[key];
            const value = newGroupValues[key as keyof TheatreValues];
            if (value === undefined) continue;

            if (cfg.kind === 'color') {
              // Theatre returns rgba {r,g,b,a} floats 0-1; convert to hex before calling setter
              const hex = rgbaToHex(value as unknown as { r: number; g: number; b: number; a: number });
              store[cfg.storeSetter](hex);
            } else {
              store[cfg.storeSetter](value);
            }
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

    // Guard: skip sync if any numeric value is NaN (store not initialized yet)
    const hasNaN = THEATRE_PROPERTY_KEYS.some(key => {
      const val = currentValues[key];
      return typeof val === 'number' && Number.isNaN(val);
    });
    if (hasNaN) return;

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
