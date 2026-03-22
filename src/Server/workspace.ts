import {
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  statSync,
  mkdirSync,
  rmSync,
  unlinkSync,
} from 'fs';
import { join, resolve, basename, dirname } from 'path';

let WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';

export function setWorkspacePath(path: string): void {
  WORKSPACE_PATH = path;
}

export function getWorkspacePath(): string {
  return WORKSPACE_PATH;
}

interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modifiedAt?: string;
  createdAt?: string;
}

interface FileContent {
  path: string;
  content: string;
  encoding: 'utf-8' | 'base64';
}

export function sanitizePath(userPath: string): string {
  // Handle root path
  if (userPath === '/' || userPath === '') {
    return WORKSPACE_PATH;
  }

  // Remove leading slash if present for relative resolution
  const relativePath = userPath.startsWith('/') ? userPath.slice(1) : userPath;
  const absolutePath = resolve(WORKSPACE_PATH, relativePath);

  if (!absolutePath.startsWith(WORKSPACE_PATH)) {
    throw new Error('Path traversal detected');
  }
  return absolutePath;
}

export function readDir(userPath: string): FileEntry[] {
  const safePath = sanitizePath(userPath);

  if (!existsSync(safePath)) {
    throw new Error(`Directory not found: ${userPath}`);
  }

  const stats = statSync(safePath);
  if (!stats.isDirectory()) {
    throw new Error(`Not a directory: ${userPath}`);
  }

  const entries = readdirSync(safePath, { withFileTypes: true });

  return entries
    .filter(entry => !entry.name.startsWith('.'))
    .map(entry => {
      const entryPath = join(safePath, entry.name);
      const relativePath = join(userPath, entry.name);
      const entryStats = statSync(entryPath);

      return {
        name: entry.name,
        path: relativePath,
        type: (entry.isDirectory() ? 'directory' : 'file') as 'file' | 'directory',
        size: entry.isFile() ? entryStats.size : undefined,
        modifiedAt: entryStats.mtime.toISOString(),
        createdAt: entryStats.birthtime.toISOString(),
      };
    })
    .sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'directory' ? -1 : 1;
    });
}

export function readFile(userPath: string): FileContent {
  const safePath = sanitizePath(userPath);

  if (!existsSync(safePath)) {
    throw new Error(`File not found: ${userPath}`);
  }

  const stats = statSync(safePath);
  if (!stats.isFile()) {
    throw new Error(`Not a file: ${userPath}`);
  }

  const content = readFileSync(safePath, 'utf-8');
  return {
    path: userPath,
    content,
    encoding: 'utf-8',
  };
}

export function writeFile(userPath: string, content: string): FileContent {
  const safePath = sanitizePath(userPath);

  const parentDir = dirname(safePath);
  if (!existsSync(parentDir)) {
    mkdirSync(parentDir, { recursive: true });
  }

  writeFileSync(safePath, content, 'utf-8');

  return {
    path: userPath,
    content,
    encoding: 'utf-8',
  };
}

export function createDir(userPath: string): { path: string; created: boolean } {
  const safePath = sanitizePath(userPath);

  if (existsSync(safePath)) {
    return { path: userPath, created: false };
  }

  mkdirSync(safePath, { recursive: true });
  return { path: userPath, created: true };
}

export function deletePath(userPath: string): { path: string; deleted: boolean } {
  const safePath = sanitizePath(userPath);

  if (!existsSync(safePath)) {
    return { path: userPath, deleted: false };
  }

  const stats = statSync(safePath);

  if (stats.isDirectory()) {
    rmSync(safePath, { recursive: true });
  } else {
    unlinkSync(safePath);
  }

  return { path: userPath, deleted: true };
}

export function stat(userPath: string): FileEntry {
  const safePath = sanitizePath(userPath);

  if (!existsSync(safePath)) {
    throw new Error(`Path not found: ${userPath}`);
  }

  const stats = statSync(safePath);
  const name = basename(safePath);

  return {
    name,
    path: userPath,
    type: (stats.isDirectory() ? 'directory' : 'file') as 'file' | 'directory',
    size: stats.isFile() ? stats.size : undefined,
    modifiedAt: stats.mtime.toISOString(),
    createdAt: stats.birthtime.toISOString(),
  };
}

export function exists(userPath: string): boolean {
  const safePath = sanitizePath(userPath);
  return existsSync(safePath);
}
