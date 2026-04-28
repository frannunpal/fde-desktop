/**
 * TheatrePropertiesPanel — right panel of the DevTools window.
 *
 * Renders all Theatre property groups as collapsible sections.
 * The special 'Debug' group renders the full Scene Inspector UI
 * (hierarchy tree + object inspector + BBox/Wire toggles) instead
 * of generic number sliders.
 */

import { type FC, useState } from 'react';
import {
  type TheatreValues,
  type TheatrePropertyConfig,
  type TheatreGroupName,
  THEATRE_GROUP_NAMES,
  THEATRE_GROUPS,
} from './theatreSchema';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useTheatreValues } from './TheatreEditor';
import { HierarchyPanel, PropertiesPanel } from './SceneDebugger/SceneDebuggerPanel';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const PROP_LABEL: React.CSSProperties = {
  fontSize: 10,
  opacity: 0.7,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const RANGE_ROW: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '110px 1fr 52px',
  alignItems: 'center',
  gap: 6,
  padding: '3px 0',
};

const NUM_INPUT_SMALL: React.CSSProperties = {
  width: '100%',
  background: 'rgba(255,255,255,0.07)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 3,
  color: '#fff',
  fontSize: 10,
  padding: '2px 4px',
  outline: 'none',
  textAlign: 'right',
};

const GROUP_HEADER: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 10px',
  cursor: 'pointer',
  background: 'rgba(255,255,255,0.04)',
  borderBottom: '1px solid rgba(255,255,255,0.06)',
  userSelect: 'none',
};

const TOGGLE_BTN_BASE: React.CSSProperties = {
  padding: '3px 8px',
  border: '1px solid rgba(255,255,255,0.2)',
  borderRadius: 4,
  color: '#fff',
  fontSize: 10,
  cursor: 'pointer',
};

// ---------------------------------------------------------------------------
// TheatreGroupSection — generic number sliders
// ---------------------------------------------------------------------------

interface TheatreGroupSectionProps {
  groupName: TheatreGroupName;
  values: TheatreValues;
}

const TheatreGroupSection: FC<TheatreGroupSectionProps> = ({ groupName, values }) => {
  const [collapsed, setCollapsed] = useState(false);
  const store = useCitiesStore;
  const groupProps = THEATRE_GROUPS[groupName] as Record<string, TheatrePropertyConfig>;

  return (
    <div>
      <div style={GROUP_HEADER} onClick={() => setCollapsed(c => !c)}>
        <span style={{ fontSize: 9, opacity: 0.5 }}>{collapsed ? '▸' : '▾'}</span>
        <span style={{ fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 }}>{groupName}</span>
      </div>
      {!collapsed && (
        <div style={{ padding: '4px 10px 6px' }}>
          {Object.entries(groupProps).map(([key, config]) => {
            const value = values[key as keyof TheatreValues] as number;
            const setter = (store.getState() as any)[config.storeSetter] as (v: number) => void;

            return (
              <div key={key} style={RANGE_ROW}>
                <span style={PROP_LABEL} title={key}>
                  {key}
                </span>
                <input
                  type="range"
                  min={config.min}
                  max={config.max}
                  step={(config.max - config.min) / 200}
                  value={value}
                  style={{ width: '100%' }}
                  onChange={e => setter(parseFloat(e.currentTarget.value))}
                />
                <input
                  type="number"
                  style={NUM_INPUT_SMALL}
                  value={value.toFixed(3)}
                  step={(config.max - config.min) / 200}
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
    </div>
  );
};

// ---------------------------------------------------------------------------
// DebugGroupSection — Scene Inspector (hierarchy + properties + toggles)
// ---------------------------------------------------------------------------

const DebugGroupSection: FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const showBoundingBox = useCitiesStore(s => s.showBoundingBox);
  const showWireframe = useCitiesStore(s => s.showWireframe);
  const setShowBoundingBox = useCitiesStore(s => s.setShowBoundingBox);
  const setShowWireframe = useCitiesStore(s => s.setShowWireframe);

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={GROUP_HEADER} onClick={() => setCollapsed(c => !c)}>
        <span style={{ fontSize: 9, opacity: 0.5 }}>{collapsed ? '▸' : '▾'}</span>
        <span style={{ fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 }}>Debug</span>
      </div>

      {!collapsed && (
        <>
          {/* BBox / Wireframe toggles */}
          <div style={{ padding: '6px 10px', display: 'flex', gap: 6 }}>
            <button
              onClick={() => setShowBoundingBox(showBoundingBox >= 0.5 ? 0 : 1)}
              style={{
                ...TOGGLE_BTN_BASE,
                background:
                  showBoundingBox >= 0.5 ? 'rgba(74,170,153,0.35)' : 'rgba(255,255,255,0.08)',
              }}
            >
              BBox
            </button>
            <button
              onClick={() => setShowWireframe(showWireframe >= 0.5 ? 0 : 1)}
              style={{
                ...TOGGLE_BTN_BASE,
                background:
                  showWireframe >= 0.5 ? 'rgba(74,170,153,0.35)' : 'rgba(255,255,255,0.08)',
              }}
            >
              Wire
            </button>
          </div>

          {/* Scene hierarchy + inspector in a two-column layout */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              minHeight: 300,
              borderTop: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <div style={{ borderRight: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
              <HierarchyPanel />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <PropertiesPanel />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// TheatrePropertiesPanel
// ---------------------------------------------------------------------------

export const TheatrePropertiesPanel: FC = () => {
  const values = useTheatreValues();

  if (!values) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.3,
          fontSize: 10,
          height: '100%',
        }}
      >
        Editor not active
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div
        style={{
          padding: '8px 10px 6px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <span style={{ fontWeight: 'bold', fontSize: 11 }}>Scene Properties</span>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        {THEATRE_GROUP_NAMES.map(groupName =>
          groupName === 'Debug' ? (
            <DebugGroupSection key="Debug" />
          ) : (
            <TheatreGroupSection key={groupName} groupName={groupName} values={values} />
          ),
        )}
      </div>
    </div>
  );
};
