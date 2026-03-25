import { generateUUID } from '@/Shared/Utils/uuid';

export interface LauncherFolder {
  id: string;
  name: string;
  fcIcon: string;
  appIds: string[];
  isExpanded: boolean;
  isPredefined: boolean;
  order: number;
}

export interface LauncherFolderInput {
  name: string;
  fcIcon: string;
  appIds?: string[];
  isExpanded?: boolean;
  isPredefined?: boolean;
  order?: number;
}

export const createLauncherFolder = (input: LauncherFolderInput): LauncherFolder => ({
  id: generateUUID(),
  name: input.name,
  fcIcon: input.fcIcon,
  appIds: input.appIds ?? [],
  isExpanded: input.isExpanded ?? false,
  isPredefined: input.isPredefined ?? false,
  order: input.order ?? 0,
});

export const createPredefinedLauncherFolder = (
  input: Omit<LauncherFolderInput, 'isPredefined'>,
): LauncherFolder => ({
  id: generateUUID(),
  name: input.name,
  fcIcon: input.fcIcon,
  appIds: input.appIds ?? [],
  isExpanded: input.isExpanded ?? false,
  isPredefined: true,
  order: input.order ?? 0,
});

export const updateLauncherFolder = (
  folder: LauncherFolder,
  updates: Partial<Omit<LauncherFolder, 'id' | 'isPredefined'>>,
): LauncherFolder => ({
  ...folder,
  ...updates,
});
