import type { DesktopIconEntity } from '../../interfaces/IDesktopIcon';
import type { DesktopIconInput } from '../../types/DesktopIconTypes';
import { generateUUID } from '../../utils/uuid';

export const createDesktopIcon = (input: DesktopIconInput): DesktopIconEntity => ({
  ...input,
  id: generateUUID(),
});
