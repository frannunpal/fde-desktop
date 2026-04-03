import type { WindowEntity } from '../../interfaces/WindowEntity';
import type { WindowInput } from '../../types/WindowTypes';
import { generateUUID } from '../../utils/uuid';

export const createWindow = (input: WindowInput): WindowEntity => ({
  alwaysOnTop: false,
  ...input,
  id: generateUUID(),
  isOpen: true,
  state: 'normal',
  zIndex: 0,
});
