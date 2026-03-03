import type { FC } from 'react';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { useBiIconElement } from '@presentation/Hooks/useBiIcon';

interface AppIconProps {
  fcIcon?: string;
  fallback?: string;
  size?: number;
}

const AppIcon: FC<AppIconProps> = ({ fcIcon, fallback, size = 20 }) => {
  const isBiIcon = fcIcon?.startsWith('Bi');

  const fcElement = useFcIconElement(isBiIcon ? '' : (fcIcon ?? ''), { size });
  const biElement = useBiIconElement(isBiIcon ? (fcIcon ?? '') : '', { size });

  if (isBiIcon && biElement) return biElement;
  if (!isBiIcon && fcElement) return fcElement;
  if (fallback) return <span aria-hidden="true">{fallback}</span>;
  return null;
};

export default AppIcon;
