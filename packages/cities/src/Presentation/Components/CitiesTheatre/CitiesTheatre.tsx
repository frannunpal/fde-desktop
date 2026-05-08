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

import { type FC, useState } from 'react';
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
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className={`${styles.root} ${fullScreen ? styles.rootFullScreen : ''}`}>
      <TheatreToolbar onSearchChange={setSearchQuery} />

      <div className={styles.main}>
        {/* Left: section hierarchy */}
        <TheatreHierarchy
          selectedGroup={selectedGroup}
          onSelectGroup={setSelectedGroup}
          searchQuery={searchQuery}
        />

        {/* Right: property editors */}
        <TheatreProperties selectedGroup={selectedGroup} />
      </div>
    </div>
  );
};
