/**
 * SceneInspectorLayout — 3-column Blender-style editor layout
 *
 * When showTheatreEditor is true and viewMode is '3d':
 *   [HierarchyPanel 240px | {children} 1fr | SceneInspectorPanel 320px]
 *
 * Otherwise renders {children} unchanged in the original <div> wrapper.
 * The Canvas inside {children} is NEVER re-mounted or re-keyed.
 *
 * The right SceneInspectorPanel has two tabs:
 *  - "Inspector": transform + material of the selected hierarchy node
 *  - "Scene":     all Theatre property groups (Lighting, Sky, Z Layers, …)
 *
 * Auto-switches to Inspector tab when user selects a node, Scene tab when nothing selected.
 */

import { type FC, type ReactNode, useState, useEffect } from 'react';
import { Tabs, ScrollArea, Text } from '@mantine/core';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useSceneDebugStore } from './SceneDebugger/sceneDebugStore';
import { HierarchyPanel, PropertiesPanel } from './SceneDebugger/SceneDebuggerPanel';
import { useTheatreValues } from './TheatreEditor';
import {
  type TheatreValues,
  type TheatrePropertyConfig,
  type TheatreGroupName,
  THEATRE_GROUP_NAMES,
  THEATRE_GROUPS,
} from './theatreSchema';
import { ENVIRONMENT_PRESETS } from '../../../Shared/Constants';
import styles from './SceneDebugger/SceneInspector.module.css';

const isDev = import.meta.env.DEV;

// ---------------------------------------------------------------------------
// TheatreGroupSection — collapsible slider group for one Theatre property group
// ---------------------------------------------------------------------------

interface TheatreGroupSectionProps {
  groupName: TheatreGroupName;
  values: TheatreValues;
}

const TheatreGroupSection: FC<TheatreGroupSectionProps> = ({ groupName, values }) => {
  const [open, setOpen] = useState(groupName === 'Lighting' || groupName === 'Sky');
  const store = useCitiesStore;
  const groupProps = THEATRE_GROUPS[groupName] as Record<string, TheatrePropertyConfig>;

  // Special rendering for Debug group: show BBox/Wire toggles as full buttons
  if (groupName === 'Debug') {
    const showBoundingBox    = useCitiesStore(s => s.showBoundingBox);
    const showWireframe      = useCitiesStore(s => s.showWireframe);
    const setShowBoundingBox = useCitiesStore(s => s.setShowBoundingBox);
    const setShowWireframe   = useCitiesStore(s => s.setShowWireframe);

    return (
      <>
        <div className={styles.groupHeader} onClick={() => setOpen(o => !o)}>
          <span className={styles.groupChevron}>{open ? <FaChevronDown /> : <FaChevronRight />}</span>
          <span className={styles.groupTitle}>{groupName}</span>
        </div>
        {open && (
          <div className={styles.toggleRow}>
            <button
              onClick={() => setShowBoundingBox(showBoundingBox >= 0.5 ? 0 : 1)}
              className={`${styles.toggleBtn} ${showBoundingBox >= 0.5 ? styles.toggleBtnActive : ''}`}
            >
              BBox {showBoundingBox >= 0.5 ? '●' : '○'}
            </button>
            <button
              onClick={() => setShowWireframe(showWireframe >= 0.5 ? 0 : 1)}
              className={`${styles.toggleBtn} ${showWireframe >= 0.5 ? styles.toggleBtnActive : ''}`}
            >
              Wire {showWireframe >= 0.5 ? '●' : '○'}
            </button>
          </div>
        )}
      </>
    );
  }

  // Special rendering for Environment group: show preset name
  if (groupName === 'Environment') {
    const presetIndex = values['environmentPresetIndex'] ?? 0;
    const setter = (store.getState() as any)['setEnvironmentPresetIndex'] as (v: number) => void;
    const presetName = ENVIRONMENT_PRESETS[Math.round(presetIndex)] ?? 'city';

    return (
      <>
        <div className={styles.groupHeader} onClick={() => setOpen(o => !o)}>
          <span className={styles.groupChevron}>{open ? <FaChevronDown /> : <FaChevronRight />}</span>
          <span className={styles.groupTitle}>{groupName}</span>
          <span className={styles.groupBadge}>{presetName}</span>
        </div>
        {open && (
          <div className={styles.sectionBody}>
            <div className={styles.theatrePropRow}>
              <span className={styles.theatrePropLabel}>Preset</span>
              <input
                type="range"
                min={0}
                max={ENVIRONMENT_PRESETS.length - 1}
                step={1}
                value={Math.round(presetIndex)}
                style={{ width: '100%' }}
                onChange={e => setter(parseInt(e.currentTarget.value))}
              />
              <span style={{ fontSize: 10, opacity: 0.5, textAlign: 'right' }}>{presetName}</span>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className={styles.groupHeader} onClick={() => setOpen(o => !o)}>
        <span className={styles.groupChevron}>{open ? <FaChevronDown /> : <FaChevronRight />}</span>
        <span className={styles.groupTitle}>{groupName}</span>
      </div>
      {open && (
        <div className={styles.sectionBody}>
          {Object.entries(groupProps).map(([key, config]) => {
            const value = values[key as keyof TheatreValues] as number;
            const setter = (store.getState() as any)[config.storeSetter] as (v: number) => void;
            const range = config.max - config.min;
            const step = range / 200;

            return (
              <div key={key} className={styles.theatrePropRow}>
                <span className={styles.theatrePropLabel} title={key}>{key}</span>
                <input
                  type="range"
                  min={config.min}
                  max={config.max}
                  step={step}
                  value={value}
                  style={{ width: '100%' }}
                  onChange={e => setter(parseFloat(e.currentTarget.value))}
                />
                <input
                  type="number"
                  className={styles.numInput}
                  value={value.toFixed(3)}
                  step={step}
                  onChange={e => {
                    const v = parseFloat(e.currentTarget.value);
                    if (!isNaN(v)) setter(v);
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// ScenePropertiesPanel — Scene tab content (Theatre groups)
// ---------------------------------------------------------------------------

const ScenePropertiesPanel: FC = () => {
  const values = useTheatreValues();

  if (!values) {
    return (
      <div className={styles.emptyState}>
        <Text size="xs" c="dimmed">Editor not active</Text>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {THEATRE_GROUP_NAMES.map(groupName => (
        <TheatreGroupSection key={groupName} groupName={groupName} values={values} />
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// RightInspectorPanel — Tabs: Inspector | Scene
// ---------------------------------------------------------------------------

const RightInspectorPanel: FC = () => {
  const selectedObjectId = useSceneDebugStore(s => s.selectedObjectId);
  const [tab, setTab] = useState<string>('scene');

  // Auto-switch to inspector when user selects a node
  useEffect(() => {
    if (selectedObjectId) setTab('inspector');
  }, [selectedObjectId]);

  return (
    <div
      data-testid="scene-inspector-panel"
      style={{
        width: 320,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        background: 'var(--mantine-color-dark-8, #1a1a1a)',
        borderLeft: '1px solid var(--color-surface-border, rgba(128,128,128,0.15))',
      }}
    >
      <Tabs
        value={tab}
        onChange={v => v && setTab(v)}
        style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}
        styles={{
          root: { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
          panel: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
        }}
      >
        <Tabs.List>
          <Tabs.Tab value="inspector" style={{ fontSize: 11 }}>Inspector</Tabs.Tab>
          <Tabs.Tab value="scene" style={{ fontSize: 11 }}>Scene</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="inspector">
          <PropertiesPanel />
        </Tabs.Panel>

        <Tabs.Panel value="scene">
          <ScrollArea style={{ height: '100%' }} type="scroll">
            <ScenePropertiesPanel />
          </ScrollArea>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
};

// ---------------------------------------------------------------------------
// SceneInspectorLayout — 3-column wrapper
// ---------------------------------------------------------------------------

interface SceneInspectorLayoutProps {
  children: ReactNode;
}

export const SceneInspectorLayout: FC<SceneInspectorLayoutProps> = ({ children }) => {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);
  const viewMode          = useCitiesStore(s => s.viewMode);

  const active = isDev && showTheatreEditor && viewMode === '3d';

  if (!active) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        {children}
      </div>
    );
  }

  return (
    <div
      data-testid="scene-inspector-layout"
      style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}
    >
      {/* Left: Hierarchy 240px */}
      <div
        data-testid="scene-hierarchy-panel"
        style={{
          width: 240,
          flexShrink: 0,
          height: '100%',
          overflow: 'hidden',
          borderRight: '1px solid var(--color-surface-border, rgba(128,128,128,0.15))',
        }}
      >
        <HierarchyPanel />
      </div>

      {/* Center: canvas (always rendered, never re-keyed) */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {children}
      </div>

      {/* Right: Inspector / Scene tabs 320px */}
      <RightInspectorPanel />
    </div>
  );
};
