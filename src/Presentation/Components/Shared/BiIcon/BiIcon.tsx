import type { FC } from 'react';
import { useBiIconElement } from '@presentation/Hooks/useBiIcon';

interface BiIconProps {
  name: string;
  size?: number;
  color?: string;
}

const BiIcon: FC<BiIconProps> = ({ name, size = 20, color }) => {
  return useBiIconElement(name, { size, color }) ?? null;
};

export default BiIcon;
