/**
 * TheatreStatusBar — Status bar for CitiesTheatre
 *
 * Note: FPS/stats are shown via _StatsWidget integrated in DeckGLMap.
 * This component provides a simple status strip at the bottom of the
 * theatre panel showing playback state.
 */

import { type FC } from 'react';
import { useTheatreAnimation } from './useTheatreAnimation';
import styles from './CitiesTheatre.module.css';

export const TheatreStatusBar: FC = () => {
  const { isPlaying, timeOfDay } = useTheatreAnimation();

  return (
    <div className={styles.statusBar}>
      <span>{isPlaying ? '▶ Playing' : '⏸ Paused'}</span>
      <span>{timeOfDay.toFixed(1)}h</span>
    </div>
  );
};
