import { readDir, readFile, writeFile, createDir, deletePath, stat, exists } from '../workspace';

interface FSRequest {
  path: string;
  content?: string;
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
          return jsonError('Invalid action. Use: readdir, read, stat, exists', 400);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return jsonError(message, 404);
    }
  }

  if (method === 'POST') {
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
      const { path: bodyPath } = body;

      if (!bodyPath) {
        return jsonError('Missing "path" in request body', 400);
      }

      return jsonResponse(createDir(bodyPath));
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
