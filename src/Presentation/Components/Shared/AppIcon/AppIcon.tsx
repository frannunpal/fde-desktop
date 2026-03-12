import type { FC } from 'react';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { useBiIconElement } from '@presentation/Hooks/useBiIcon';
import { useVscIconElement } from '@presentation/Hooks/useVscIcon';

interface AppIconProps {
  fcIcon?: string;
  fallback?: string;
  iconUrl?: string;
  size?: number;
  color?: string;
}

const AppIcon: FC<AppIconProps> = ({ fcIcon, fallback, iconUrl, size = 20, color }) => {
  const isBiIcon = fcIcon?.startsWith('Bi');
  const isVscIcon = fcIcon?.startsWith('Vsc');

  const fcElement = useFcIconElement(!isBiIcon && !isVscIcon ? (fcIcon ?? '') : '', { size });
  const biElement = useBiIconElement(isBiIcon ? (fcIcon ?? '') : '', { size, color });
  const vscElement = useVscIconElement(isVscIcon ? (fcIcon ?? '') : '', { size });

  if (iconUrl) {
    return <img src={iconUrl} alt="" width={size} height={size} style={{ objectFit: 'contain' }} />;
  }

  if (isBiIcon && biElement) return biElement;
  if (isVscIcon && vscElement) return vscElement;
  if (fcElement) return fcElement;
  if (fallback) return <span aria-hidden="true">{fallback}</span>;
  return null;
};

export default AppIcon;
