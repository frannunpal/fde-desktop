import type { FC } from 'react';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { useFiIconElement } from '@presentation/Hooks/useFiIcon';
import { useVscIconElement } from '@presentation/Hooks/useVscIcon';
import { resolveUrl } from '@/Shared/Utils/getBaseUrl';

interface AppIconProps {
  fcIcon?: string;
  fallback?: string;
  iconUrl?: string;
  size?: number;
  color?: string;
}

const AppIcon: FC<AppIconProps> = ({ fcIcon, fallback, iconUrl, size = 20, color }) => {
  const isFiIcon = fcIcon?.startsWith('Fi');
  const isVscIcon = fcIcon?.startsWith('Vsc');

  const fcElement = useFcIconElement(!isFiIcon && !isVscIcon ? (fcIcon ?? '') : '', { size });
  const fiElement = useFiIconElement(isFiIcon ? (fcIcon ?? '') : '', { size, color });
  const vscElement = useVscIconElement(isVscIcon ? (fcIcon ?? '') : '', { size });

  if (iconUrl) {
    const resolvedIconUrl = resolveUrl(iconUrl);
    return (
      <img
        src={resolvedIconUrl}
        alt=""
        width={size}
        height={size}
        style={{ objectFit: 'contain' }}
      />
    );
  }

  if (isFiIcon && fiElement) return fiElement;
  if (isVscIcon && vscElement) return vscElement;
  if (fcElement) return fcElement;
  if (fallback) return <span aria-hidden="true">{fallback}</span>;
  return null;
};

export default AppIcon;
