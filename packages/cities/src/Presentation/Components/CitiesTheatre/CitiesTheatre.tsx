/**
 * CitiesTheatre — Main theatre/playback UI component for DeckGL 3D map
 *
 * Provides a focused panel for animating and controlling all scene parameters:
 * - Left: section hierarchy tree
 * - Right: property editors for the selected section
 * - Toolbar: search + playback controls
 * - Optional FPS overlay via StatsWidget
 *
 * This component is designed to be embedded inside the DeckGL map view
 * as a floating overlay panel (toggleable), or rendered as a standalone app.
 */

import { type FC, useState, useMemo } from 'react';
import { useSkin } from '@fde-desktop/fde-core';
import { type TheatreGroupName } from './theatreSchema';
import { TheatreToolbar } from './TheatreToolbar';
import { TheatreHierarchy } from './TheatreHierarchy';
import { TheatreProperties } from './TheatreProperties';
import styles from './CitiesTheatre.module.css';

export type AnyGroupName = TheatreGroupName;

interface CitiesTheatreProps {
  /** Render as full-screen app (true) or overlay panel (false, default) */
  fullScreen?: boolean;
  /** Initial selected group */
  initialGroup?: AnyGroupName;
}

export const CitiesTheatre: FC<CitiesTheatreProps> = ({
  fullScreen = false,
  initialGroup = 'Lighting',
}) => {
  const [selectedGroup, setSelectedGroup] = useState<AnyGroupName>(initialGroup);
  const skin = useSkin();

  // Derive skin-aware CSS vars that cascade to all children
  const cssVars = useMemo(() => {
    const wc = skin?.colors?.window; // Dracula: #44475a, Nord: #3b4252, ...
    if (!wc) return undefined;
    return {
      '--cities-bg': wc,
      '--cities-surface': wc, // same as bg, children can darken/lighten
      '--cities-border': `${wc}55`, // window color at 33% opacity
    } as React.CSSProperties;
  }, [skin]);

  return (
    <div className={`${styles.root} ${fullScreen ? styles.rootFullScreen : ''}`} style={cssVars}>
      <TheatreToolbar />

      <div className={styles.main}>
        {/* Left: section hierarchy */}
        <TheatreHierarchy selectedGroup={selectedGroup} onSelectGroup={setSelectedGroup} />

        {/* Right: property editors */}
        <TheatreProperties selectedGroup={selectedGroup} />
      </div>
    </div>
  );
};
