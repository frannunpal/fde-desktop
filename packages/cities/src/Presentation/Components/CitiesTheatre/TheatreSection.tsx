/**
 * TheatreSection — Collapsible accordion section for one Theatre property group
 *
 * Based on the TheatreGroupSection pattern from SceneInspectorLayout.
 * Renders a header (clickable to expand/collapse) and a body with all
 * parameter editors for that group.
 */

import { type FC, useState } from 'react';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import {
  type TheatreValues,
  type TheatrePropertyConfig,
  type TheatreGroupName,
  THEATRE_GROUPS,
} from '../MapCanvas3D/theatreSchema';
import styles from './CitiesTheatre.module.css';

interface TheatreSectionProps {
  groupName: TheatreGroupName;
  values: TheatreValues;
  /** Default open state (first section open by default) */
  defaultOpen?: boolean;
}

export const TheatreSection: FC<TheatreSectionProps> = ({
  groupName,
  values,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const store = useCitiesStore;
  const groupProps = THEATRE_GROUPS[groupName] as Record<string, TheatrePropertyConfig>;

  // Special rendering for Debug group: show BBox/Wire toggles as full buttons
  if (groupName === 'Debug') {
    const showBoundingBox = useCitiesStore(s => s.showBoundingBox);
    const showWireframe = useCitiesStore(s => s.showWireframe);
    const setShowBoundingBox = useCitiesStore(s => s.setShowBoundingBox);
    const setShowWireframe = useCitiesStore(s => s.setShowWireframe);

    return (
      <div className={styles.theatreSection}>
        <div className={styles.sectionHeader} onClick={() => setOpen(o => !o)}>
          <span className={styles.sectionChevron}>
            {open ? <FaChevronDown /> : <FaChevronRight />}
          </span>
          <span className={styles.sectionTitle}>{groupName}</span>
        </div>
        {open && (
          <div className={styles.sectionBody}>
            <div className={styles.toggleRow}>
              <button
                onClick={() => setShowBoundingBox(!showBoundingBox)}
                className={`${styles.toggleBtn} ${showBoundingBox ? styles.toggleBtnActive : ''}`}
              >
                BBox {showBoundingBox ? '●' : '○'}
              </button>
              <button
                onClick={() => setShowWireframe(!showWireframe)}
                className={`${styles.toggleBtn} ${showWireframe ? styles.toggleBtnActive : ''}`}
              >
                Wire {showWireframe ? '●' : '○'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.theatreSection}>
      <div className={styles.sectionHeader} onClick={() => setOpen(o => !o)}>
        <span className={styles.sectionChevron}>
          {open ? <FaChevronDown /> : <FaChevronRight />}
        </span>
        <span className={styles.sectionTitle}>{groupName}</span>
      </div>
      {open && (
        <div className={styles.sectionBody}>
          {Object.entries(groupProps).map(([key, config]) => {
            const value = values[key as keyof TheatreValues];

            // Boolean rendering: toggle button
            if (config.kind === 'boolean') {
              const boolVal = value as boolean;
              const setter = (store.getState() as unknown as Record<string, unknown>)[config.storeSetter] as (v: boolean) => void;
              return (
                <div key={key} className={styles.propRow}>
                  <span className={styles.propLabel} title={key}>{key}</span>
                  <button
                    className={`${styles.toggleBtn} ${boolVal ? styles.toggleBtnActive : ''}`}
                    onClick={() => setter(!boolVal)}
                  >
                    {boolVal ? '● On' : '○ Off'}
                  </button>
                </div>
              );
            }

            // Color or select (string): read-only display
            if (config.kind === 'color' || config.kind === 'select') {
              return (
                <div key={key} className={styles.propRow}>
                  <span className={styles.propLabel} title={key}>{key}</span>
                  <span className={styles.propValue}>{String(value)}</span>
                </div>
              );
            }

            // Number rendering: slider + number input
            const numVal = value as number;
            const numConfig = config as { min: number; max: number; storeSetter: string };
            const setter = (store.getState() as unknown as Record<string, unknown>)[numConfig.storeSetter] as (v: number) => void;
            const range = numConfig.max - numConfig.min;
            const step = range / 200;

            return (
              <div key={key} className={styles.propRow}>
                <span className={styles.propLabel} title={key}>{key}</span>
                <input
                  type="range"
                  min={numConfig.min}
                  max={numConfig.max}
                  step={step}
                  value={numVal}
                  className={styles.slider}
                  onChange={e => setter(parseFloat(e.currentTarget.value))}
                />
                <input
                  type="number"
                  className={styles.numInput}
                  value={numVal.toFixed(3)}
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
    </div>
  );
};
