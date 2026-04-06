import type { FileSystemNodeType } from '../types/FileSystemTypes';

export interface FileSystemNode {
  id: string;
  name: string;
  type: FileSystemNodeType;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
}
