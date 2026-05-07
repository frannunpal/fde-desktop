/**
 * TheatreToolbar — Top toolbar with search + playback controls
 */

import { type FC, useState } from 'react';
import { FaPlay, FaPause, FaUndo, FaSearch } from 'react-icons/fa';
import { useTheatreAnimation } from './useTheatreAnimation';
import styles from './CitiesTheatre.module.css';

interface TheatreToolbarProps {
  onSearchChange?: (query: string) => void;
}

export const TheatreToolbar: FC<TheatreToolbarProps> = ({ onSearchChange }) => {
  const [search, setSearch] = useState('');
  const { isPlaying, play, pause, reset } = useTheatreAnimation();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    onSearchChange?.(e.target.value);
  };

  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarSearch}>
        <FaSearch className={styles.searchIcon} />
        <input
          type="text"
          placeholder="Search sections..."
          value={search}
          onChange={handleSearchChange}
          className={styles.searchInput}
        />
      </div>
      <div className={styles.toolbarControls}>
        <button
          className={`${styles.controlBtn} ${isPlaying ? styles.controlBtnActive : ''}`}
          onClick={isPlaying ? pause : play}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <FaPause /> : <FaPlay />}
        </button>
        <button
          className={styles.controlBtn}
          onClick={reset}
          title="Reset to defaults"
        >
          <FaUndo />
        </button>
      </div>
    </div>
  );
};
