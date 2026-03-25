import type { CreateFolderOptions } from '@/Shared/Interfaces/CreateFolderOptions';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import { generateUUID } from '@/Shared/Utils/uuid';
export type { FileSystemNodeType, FSNode } from '@/Shared/Types/FileSystemTypes';

export const createFolder = (
  name: string,
  parentId: string | null = null,
  options: CreateFolderOptions = {},
): FolderNode => ({
  id: generateUUID(),
  name,
  type: 'folder',
  parentId,
  children: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...options,
});

export const createFile = (
  name: string,
  content: string,
  parentId: string | null = null,
  mimeType?: string,
  url?: string,
): FileNode => ({
  id: generateUUID(),
  name,
  type: 'file',
  content,
  mimeType,
  parentId,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...(url !== undefined ? { url } : {}),
});
