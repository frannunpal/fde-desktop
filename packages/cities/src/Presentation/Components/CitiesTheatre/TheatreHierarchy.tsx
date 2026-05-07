/**
 * TheatreHierarchy — Left panel tree of all Theatre section groups
 *
 * Displays all THEATRE_GROUPS as a navigable list.
 * Clicking a group selects it and highlights it in the right panel.
 */

import { type FC } from 'react';
import { FaChevronRight } from 'react-icons/fa';
import { THEATRE_GROUP_NAMES, type TheatreGroupName } from '../MapCanvas3D/theatreSchema';
import styles from './CitiesTheatre.module.css';

interface TheatreHierarchyProps {
  selectedGroup: TheatreGroupName | null;
  onSelectGroup: (group: TheatreGroupName) => void;
  searchQuery?: string;
}

export const TheatreHierarchy: FC<TheatreHierarchyProps> = ({
  selectedGroup,
  onSelectGroup,
  searchQuery = '',
}) => {
  // Filter groups by search query
  const visibleGroups = THEATRE_GROUP_NAMES.filter(name =>
    name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className={styles.hierarchy}>
      <div className={styles.hierarchyTitle}>Sections</div>
      <div className={styles.hierarchyList}>
        {visibleGroups.map(name => (
          <div
            key={name}
            className={`${styles.hierarchyItem} ${selectedGroup === name ? styles.hierarchyItemSelected : ''}`}
            onClick={() => onSelectGroup(name)}
          >
            <span className={styles.hierarchyChevron}>
              <FaChevronRight />
            </span>
            <span className={styles.hierarchyName}>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
