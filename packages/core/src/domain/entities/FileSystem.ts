import type { CreateFolderOptions } from '../../interfaces';
import type { FileNode, FolderNode } from '../../interfaces';
import { generateUUID } from '../../utils/uuid';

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
