import type { DesktopIconEntity } from '../interfaces/IDesktopIcon';

export type DesktopIconInput = Omit<DesktopIconEntity, 'id'>;
