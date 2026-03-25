import type { DesktopIconEntity } from '@/Shared/Interfaces/IDesktopIcon';
export type { DesktopIconInput } from '@/Shared/Types/DesktopIconTypes';
import type { DesktopIconInput } from '@/Shared/Types/DesktopIconTypes';
import { generateUUID } from '@/Shared/Utils/uuid';

export const createDesktopIcon = (input: DesktopIconInput): DesktopIconEntity => ({
  ...input,
  id: generateUUID(),
});
