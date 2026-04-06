import type { FC } from 'react';
import { useVscIconElement } from '../../hooks/useDynamicIcon';

interface VscIconProps {
  name: string;
  size?: number;
  color?: string;
}

const VscIcon: FC<VscIconProps> = ({ name, size = 20, color }) => {
  return useVscIconElement(name, { size, color }) ?? null;
};

export default VscIcon;
