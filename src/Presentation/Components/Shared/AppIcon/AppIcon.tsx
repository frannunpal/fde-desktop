import type { FC } from 'react';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { useBiIconElement } from '@presentation/Hooks/useBiIcon';

interface AppIconProps {
  fcIcon?: string;
  fallback?: string;
  iconUrl?: string;
  size?: number;
  color?: string;
}

const AppIcon: FC<AppIconProps> = ({ fcIcon, fallback, iconUrl, size = 20, color }) => {
  const isBiIcon = fcIcon?.startsWith('Bi');

  const fcElement = useFcIconElement(isBiIcon ? '' : (fcIcon ?? ''), { size });
  const biElement = useBiIconElement(isBiIcon ? (fcIcon ?? '') : '', { size, color });

  if (iconUrl) {
    return <img src={iconUrl} alt="" width={size} height={size} style={{ objectFit: 'contain' }} />;
  }

  if (isBiIcon && biElement) return biElement;
  if (!isBiIcon && fcElement) return fcElement;
  if (fallback) return <span aria-hidden="true">{fallback}</span>;
  return null;
};

export default AppIcon;
