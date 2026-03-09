import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';

const now = new Date();

export const mockFolderDesktop: FolderNode = {
  id: 'folder-desktop',
  name: 'Desktop',
  type: 'folder',
  parentId: null,
  children: ['folder-projects'],
  createdAt: now,
  updatedAt: now,
};

export const mockFolderDocuments: FolderNode = {
  id: 'folder-documents',
  name: 'Documents',
  type: 'folder',
  parentId: null,
  children: ['folder-work'],
  createdAt: now,
  updatedAt: now,
};

export const mockFolderProjects: FolderNode = {
  id: 'folder-projects',
  name: 'Projects',
  type: 'folder',
  parentId: 'folder-desktop',
  children: ['folder-react-app'],
  createdAt: now,
  updatedAt: now,
};

export const mockFolderWork: FolderNode = {
  id: 'folder-work',
  name: 'Work',
  type: 'folder',
  parentId: 'folder-documents',
  children: [],
  createdAt: now,
  updatedAt: now,
};

export const mockFolderReactApp: FolderNode = {
  id: 'folder-react-app',
  name: 'React App',
  type: 'folder',
  parentId: 'folder-projects',
  children: [],
  createdAt: now,
  updatedAt: now,
};

export const mockFsNodes: FSNode[] = [
  mockFolderDesktop,
  mockFolderDocuments,
  mockFolderProjects,
  mockFolderWork,
  mockFolderReactApp,
];
