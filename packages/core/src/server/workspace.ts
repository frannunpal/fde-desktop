import {
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  statSync,
  mkdirSync,
  rmSync,
  unlinkSync,
  renameSync,
  copyFileSync,
} from 'fs';
import { join, resolve, basename, dirname } from 'path';

let WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';

const META_DIR = 'fde-desktop';
const META_FILE = 'meta.json';

export function setWorkspacePath(path: string): void {
  WORKSPACE_PATH = path;
}

export function getWorkspacePath(): string {
  return WORKSPACE_PATH;
}

interface FolderMetadata {
  [path: string]: {
    iconName?: string;
    iconColor?: string;
  };
}

interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modifiedAt?: string;
  createdAt?: string;
  iconName?: string;
  iconColor?: string;
}

interface FileContent {
  path: string;
  content: string;
  encoding: 'utf-8' | 'base64';
}

function getMetadataPath(): string {
  return join(WORKSPACE_PATH, META_DIR, META_FILE);
}

function readMetadata(): FolderMetadata {
  const metaPath = getMetadataPath();
  try {
    if (existsSync(metaPath)) {
      const content = readFileSync(metaPath, 'utf-8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.warn('[Workspace] Failed to read metadata:', error);
  }
  return {};
}

function writeMetadata(metadata: FolderMetadata): void {
  const metaDir = join(WORKSPACE_PATH, META_DIR);
  const metaPath = getMetadataPath();

  if (!existsSync(metaDir)) {
    mkdirSync(metaDir, { recursive: true });
  }

  writeFileSync(metaPath, JSON.stringify(metadata, null, 2), 'utf-8');
}

export function setFolderMetadata(
  userPath: string,
  metadata: { iconName?: string; iconColor?: string },
): { path: string; success: boolean } {
  const allMetadata = readMetadata();
  allMetadata[userPath] = metadata;
  writeMetadata(allMetadata);
  return { path: userPath, success: true };
}

export function getFolderMetadata(userPath: string): { iconName?: string; iconColor?: string } {
  const allMetadata = readMetadata();
  return allMetadata[userPath] || {};
}

export function sanitizePath(userPath: string, userId?: string): string {
  // Handle root path
  if (userPath === '/' || userPath === '') {
    return userId ? join(WORKSPACE_PATH, userId) : WORKSPACE_PATH;
  }

  // Remove leading slash if present for relative resolution
  const relativePath = userPath.startsWith('/') ? userPath.slice(1) : userPath;
  const base = userId ? join(WORKSPACE_PATH, userId) : WORKSPACE_PATH;
  const absolutePath = resolve(base, relativePath);

  if (!absolutePath.startsWith(base)) {
    throw new Error('Path traversal detected');
  }
  return absolutePath;
}

export function readDir(userPath: string, userId?: string): FileEntry[] {
  const safePath = sanitizePath(userPath, userId);

  if (!existsSync(safePath)) {
    throw new Error(`Directory not found: ${userPath}`);
  }

  const stats = statSync(safePath);
  if (!stats.isDirectory()) {
    throw new Error(`Not a directory: ${userPath}`);
  }

  const metadata = readMetadata();
  const entries = readdirSync(safePath, { withFileTypes: true });

  return entries
    .filter(entry => !entry.name.startsWith('.'))
    .map(entry => {
      const entryPath = join(safePath, entry.name);
      const relativePath = join(userPath, entry.name);
      const entryStats = statSync(entryPath);
      const isDir = entry.isDirectory();

      const result: FileEntry = {
        name: entry.name,
        path: relativePath,
        type: (isDir ? 'directory' : 'file') as 'file' | 'directory',
        size: entry.isFile() ? entryStats.size : undefined,
        modifiedAt: entryStats.mtime.toISOString(),
        createdAt: entryStats.birthtime.toISOString(),
      };

      if (isDir && metadata[relativePath]) {
        result.iconName = metadata[relativePath].iconName;
        result.iconColor = metadata[relativePath].iconColor;
      }

      return result;
    })
    .sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'directory' ? -1 : 1;
    });
}

export function readFile(userPath: string, userId?: string): FileContent {
  const safePath = sanitizePath(userPath, userId);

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

export function writeFile(userPath: string, content: string, userId?: string): FileContent {
  const safePath = sanitizePath(userPath, userId);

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

export function createDir(
  userPath: string,
  options?: { iconName?: string; iconColor?: string },
  userId?: string,
): { path: string; created: boolean; iconName?: string; iconColor?: string } {
  const safePath = sanitizePath(userPath, userId);

  if (existsSync(safePath)) {
    return { path: userPath, created: false };
  }

  mkdirSync(safePath, { recursive: true });

  if (options?.iconName || options?.iconColor) {
    setFolderMetadata(userPath, {
      iconName: options.iconName,
      iconColor: options.iconColor,
    });
  }

  return { path: userPath, created: true, ...options };
}

export function deletePath(userPath: string, userId?: string): { path: string; deleted: boolean } {
  const safePath = sanitizePath(userPath, userId);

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

export function stat(userPath: string, userId?: string): FileEntry {
  const safePath = sanitizePath(userPath, userId);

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

export function exists(userPath: string, userId?: string): boolean {
  const safePath = sanitizePath(userPath, userId);
  return existsSync(safePath);
}

export function resetWorkspace(): { deleted: number } {
  if (!existsSync(WORKSPACE_PATH)) {
    return { deleted: 0 };
  }
  const entries = readdirSync(WORKSPACE_PATH, { withFileTypes: true });
  let deleted = 0;
  for (const entry of entries) {
    const entryPath = join(WORKSPACE_PATH, entry.name);
    rmSync(entryPath, { recursive: true, force: true });
    deleted++;
  }
  return { deleted };
}

export function movePath(
  oldPath: string,
  newPath: string,
  userId?: string,
): { oldPath: string; newPath: string; moved: boolean; error?: string } {
  const safeOldPath = sanitizePath(oldPath, userId);
  const safeNewPath = sanitizePath(newPath, userId);

  if (!existsSync(safeOldPath)) {
    return { oldPath, newPath, moved: false, error: `Source path not found: ${oldPath}` };
  }

  // Same path - nothing to do
  if (safeOldPath === safeNewPath) {
    return { oldPath, newPath, moved: true };
  }

  if (existsSync(safeNewPath)) {
    return { oldPath, newPath, moved: false, error: `Destination already exists: ${newPath}` };
  }

  const destParent = dirname(safeNewPath);
  if (!existsSync(destParent)) {
    mkdirSync(destParent, { recursive: true });
  }

  try {
    renameSync(safeOldPath, safeNewPath);
    return { oldPath, newPath, moved: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { oldPath, newPath, moved: false, error: message };
  }
}

interface SeedManifest {
  folders?: string[];
  files?: { name: string; folder: string; url: string }[];
}

export function seedWorkspace(): { seeded: boolean; count: number } {
  const manifestPath = process.env.MANIFEST_FILE || '/app/public/fs-manifest.json';
  const publicPath = process.env.PUBLIC_PATH || '/app/public';

  if (!existsSync(manifestPath)) return { seeded: false, count: 0 };

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as SeedManifest;
  let count = 0;

  for (const folder of manifest.folders ?? []) {
    mkdirSync(join(WORKSPACE_PATH, folder), { recursive: true });
  }

  for (const file of manifest.files ?? []) {
    const src = join(publicPath, file.url);
    const dst = join(WORKSPACE_PATH, file.folder, file.name);
    if (existsSync(src) && !existsSync(dst)) {
      mkdirSync(dirname(dst), { recursive: true });
      copyFileSync(src, dst);
      count++;
    }
  }

  return { seeded: true, count };
}
