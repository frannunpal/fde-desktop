import {
  readDir,
  readFile,
  writeFile,
  createDir,
  deletePath,
  stat,
  exists,
  sanitizePath,
  movePath,
  resetWorkspace,
  seedWorkspace,
} from '../workspace';
import { existsSync, statSync, mkdirSync } from 'fs';
import { writeFile as writeBinaryFile } from 'fs/promises';
import { dirname } from 'path';

type GetAction = 'readdir' | 'read' | 'stat' | 'exists' | 'move' | 'file';

interface WriteFileBody {
  path: string;
  content?: string;
}

interface CreateDirBody {
  path: string;
  iconName?: string;
  iconColor?: string;
}

function jsonError(message: string, status: number = 400): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function jsonResponse(data: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function handleError(err: unknown, status: number = 500): Response {
  const message = err instanceof Error ? err.message : 'Unknown error';
  return jsonError(message, status);
}

export async function handleFSRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const method = req.method;
  const pathParam = url.searchParams.get('path') || '/';
  const userId = url.searchParams.get('userId') || undefined;

  if (method === 'GET') {
    const action = url.searchParams.get('action') as GetAction | null;

    try {
      switch (action) {
        case 'readdir':
          return jsonResponse(readDir(pathParam, userId));

        case 'read':
          return jsonResponse(readFile(pathParam, userId));

        case 'stat':
          return jsonResponse(stat(pathParam, userId));

        case 'exists':
          return jsonResponse({ path: pathParam, exists: exists(pathParam, userId) });

        case 'move': {
          const oldPath = url.searchParams.get('oldPath');
          const newPath = url.searchParams.get('newPath');

          if (!oldPath || !newPath) {
            return jsonError('Missing oldPath or newPath parameters', 400);
          }

          const result = movePath(oldPath, newPath, userId);

          if (result.error) {
            return jsonError(result.error, 400);
          }

          return jsonResponse(result);
        }

        case 'file': {
          const safePath = sanitizePath(pathParam);
          if (!existsSync(safePath)) {
            return jsonError('File not found', 404);
          }
          const stats = statSync(safePath);
          if (!stats.isFile()) {
            return jsonError('Not a file', 400);
          }
          const file = Bun.file(safePath);
          return new Response(file);
        }

        default:
          return jsonError('Invalid action. Use: readdir, read, stat, exists, move, file', 400);
      }
    } catch (err) {
      return handleError(err, 404);
    }
  }

  if (url.pathname === '/api/fs/reset' && method === 'POST') {
    return jsonResponse(resetWorkspace());
  }

  if (url.pathname === '/api/fs/seed' && method === 'POST') {
    return jsonResponse(seedWorkspace());
  }

  if (method === 'POST') {
    const action = url.searchParams.get('action');

    if (action === 'writeBinary') {
      try {
        const safePath = sanitizePath(pathParam);
        const parentDir = dirname(safePath);
        if (!existsSync(parentDir)) {
          mkdirSync(parentDir, { recursive: true });
        }
        const buffer = await req.arrayBuffer();
        await writeBinaryFile(safePath, Buffer.from(buffer));
        return jsonResponse({ path: pathParam, size: buffer.byteLength, written: true });
      } catch (err) {
        return handleError(err);
      }
    }

    try {
      const body = (await req.json()) as WriteFileBody;
      if (!body.path) {
        return jsonError('Missing "path" in request body', 400);
      }
      return jsonResponse(writeFile(body.path, body.content || ''));
    } catch (err) {
      return handleError(err);
    }
  }

  if (method === 'PUT') {
    try {
      const body = (await req.json()) as CreateDirBody;
      if (!body.path) {
        return jsonError('Missing "path" in request body', 400);
      }
      const options =
        body.iconName || body.iconColor
          ? { iconName: body.iconName, iconColor: body.iconColor }
          : undefined;
      return jsonResponse(createDir(body.path, options));
    } catch (err) {
      return handleError(err);
    }
  }

  if (method === 'DELETE') {
    try {
      return jsonResponse(deletePath(pathParam));
    } catch (err) {
      return handleError(err);
    }
  }

  return jsonError('Method not allowed', 405);
}
