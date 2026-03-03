import type { FC } from 'react';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';

interface DirtyIndicatorProps {
  size?: number;
}

const DirtyIndicator: FC<DirtyIndicatorProps> = ({ size = 16 }) => {
  const icon = useFcIconElement('FcSynchronize', { size });
  return (
    <span
      style={{
        color: 'orange',
        fontWeight: 'bold',
        marginLeft: '8px',
        display: 'flex',
        alignItems: 'center',
      }}
      title="Unsaved changes"
    >
      {icon}
    </span>
  );
};

export default DirtyIndicator;
