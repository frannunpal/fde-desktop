import type { WindowEntity } from '@/Shared/Interfaces/WindowEntity';
export type { WindowState, WindowInput } from '@/Shared/Types/WindowTypes';
import type { WindowInput } from '@/Shared/Types/WindowTypes';
import { generateUUID } from '@/Shared/Utils/uuid';

export const createWindow = (input: WindowInput): WindowEntity => ({
  alwaysOnTop: false,
  ...input,
  id: generateUUID(),
  isOpen: true,
  state: 'normal',
  zIndex: 0,
});
