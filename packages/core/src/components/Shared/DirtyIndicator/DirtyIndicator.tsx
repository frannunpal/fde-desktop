import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useFcIconElement } from '../../../hooks/useDynamicIcon';

interface DirtyIndicatorProps {
  size?: number;
}

const DirtyIndicator: FC<DirtyIndicatorProps> = ({ size = 16 }) => {
  const { t } = useTranslation('common');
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
      title={t('common:dirtyIndicator.unsavedChanges')}
    >
      {icon}
    </span>
  );
};

export default DirtyIndicator;
