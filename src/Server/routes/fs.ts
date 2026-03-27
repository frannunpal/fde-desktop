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
} from '../workspace';
import { existsSync, statSync } from 'fs';

interface FSRequest {
  path: string;
  content?: string;
  iconName?: string;
  iconColor?: string;
}

async function parseBody(req: Request): Promise<FSRequest> {
  return (await req.json()) as FSRequest;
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

export async function handleFSRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const method = req.method;
  const pathParam = url.searchParams.get('path') || '/';

  if (method === 'GET') {
    const action = url.searchParams.get('action');

    try {
      switch (action) {
        case 'readdir':
          return jsonResponse(readDir(pathParam));

        case 'read':
          return jsonResponse(readFile(pathParam));

        case 'stat':
          return jsonResponse(stat(pathParam));

        case 'exists':
          return jsonResponse({ path: pathParam, exists: exists(pathParam) });

        case 'move': {
          const oldPath = url.searchParams.get('oldPath');
          const newPath = url.searchParams.get('newPath');

          if (!oldPath || !newPath) {
            return jsonError('Missing oldPath or newPath parameters', 400);
          }

          const result = movePath(oldPath, newPath);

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
          if (url.pathname.endsWith('/readdir')) {
            return jsonResponse(readDir(pathParam));
          }
          if (url.pathname.endsWith('/read')) {
            return jsonResponse(readFile(pathParam));
          }
          if (url.pathname.endsWith('/stat')) {
            return jsonResponse(stat(pathParam));
          }
          return jsonError('Invalid action. Use: readdir, read, stat, exists, file', 400);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return jsonError(message, 404);
    }
  }

  if (method === 'POST') {
    const action = url.searchParams.get('action');

    // Handle binary file upload (for blobs)
    if (action === 'writeBinary') {
      try {
        const safePath = sanitizePath(pathParam);

        // Ensure parent directory exists
        const { dirname } = await import('path');
        const parentDir = dirname(safePath);
        if (!existsSync(parentDir)) {
          const { mkdirSync } = await import('fs');
          mkdirSync(parentDir, { recursive: true });
        }

        // Read the request body as ArrayBuffer and write to file
        const buffer = await req.arrayBuffer();
        const { writeFile: writeBinaryFile } = await import('fs/promises');
        await writeBinaryFile(safePath, Buffer.from(buffer));

        return jsonResponse({
          path: pathParam,
          size: buffer.byteLength,
          written: true,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return jsonError(message, 500);
      }
    }

    // Handle text file write
    try {
      const body = await parseBody(req);
      const { path: bodyPath, content } = body;

      if (!bodyPath) {
        return jsonError('Missing "path" in request body', 400);
      }

      return jsonResponse(writeFile(bodyPath, content || ''));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return jsonError(message, 500);
    }
  }

  if (method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { path: bodyPath, iconName, iconColor } = body;

      if (!bodyPath) {
        return jsonError('Missing "path" in request body', 400);
      }

      const options = iconName || iconColor ? { iconName, iconColor } : undefined;
      return jsonResponse(createDir(bodyPath, options));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return jsonError(message, 500);
    }
  }

  if (method === 'DELETE') {
    try {
      return jsonResponse(deletePath(pathParam));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return jsonError(message, 500);
    }
  }

  return jsonError('Method not allowed', 405);
}
