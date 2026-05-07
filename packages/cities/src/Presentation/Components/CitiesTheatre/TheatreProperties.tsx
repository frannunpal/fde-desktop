/**
 * TheatreProperties — Right panel showing parameter editors for the selected group
 *
 * Renders the full list of parameters for the currently selected group
 * using TheatreSection in open state.
 */

import { type FC } from 'react';
import { useTheatreValues } from '../MapCanvas3D/TheatreEditor';
import { type TheatreGroupName } from '../MapCanvas3D/theatreSchema';
import { TheatreSection } from './TheatreSection';
import styles from './CitiesTheatre.module.css';

interface TheatrePropertiesProps {
  selectedGroup: TheatreGroupName;
}

export const TheatreProperties: FC<TheatrePropertiesProps> = ({ selectedGroup }) => {
  const values = useTheatreValues();

  if (!values) {
    return (
      <div className={styles.properties}>
        <div className={styles.propertiesTitle}>{selectedGroup}</div>
        <div style={{ padding: '12px 8px', color: 'rgba(255,255,255,0.35)', fontSize: 11 }}>
          Theatre values unavailable
        </div>
      </div>
    );
  }

  return (
    <div className={styles.properties}>
      <div className={styles.propertiesTitle}>{selectedGroup}</div>
      <TheatreSection groupName={selectedGroup} values={values} defaultOpen={true} />
    </div>
  );
};
