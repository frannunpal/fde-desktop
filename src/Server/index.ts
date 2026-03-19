import { serve } from 'bun';
import { resolve } from 'path';
import { handleFSRequest } from './routes/fs';
import { handlePTYOpen, handlePTYMessage, handlePTYClose } from './routes/pty';
import type { PTYData } from './types';

const PORT = parseInt(process.env.PORT || '5173', 10);
const IS_DOCKER = process.env.IN_DOCKER === 'true';
const WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';

console.log('[Server] Starting fran-desktop server...');
console.log(`[Server] Docker mode: ${IS_DOCKER}`);
console.log(`[Server] Workspace: ${WORKSPACE_PATH}`);
console.log(`[Server] Port: ${PORT}`);

async function handleAPIRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);

  if (url.pathname.startsWith('/api/fs')) {
    return handleFSRequest(req);
  }

  if (url.pathname === '/api/runtime') {
    return new Response(
      JSON.stringify({
        docker: IS_DOCKER,
        workspace: WORKSPACE_PATH,
        version: '1.0.0',
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  return new Response('Not Found', { status: 404 });
}

serve<PTYData>({
  port: PORT,

  async fetch(req, server) {
    const url = new URL(req.url);

    // WebSocket for PTY
    if (url.pathname === '/api/pty') {
      const upgraded = server.upgrade(req, {
        data: { process: null } satisfies PTYData,
      });
      if (!upgraded) {
        return new Response('WebSocket upgrade failed', { status: 400 });
      }
      return undefined;
    }

    // API routes
    if (url.pathname.startsWith('/api/')) {
      return handleAPIRequest(req);
    }

    // Serve static files from dist/
    const staticPath = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const filePath = resolve(process.cwd(), 'dist', staticPath);

    try {
      const file = Bun.file(filePath);
      if (await file.exists()) {
        return new Response(file);
      }
    } catch {
      // File doesn't exist
    }

    // SPA fallback
    try {
      const indexFile = Bun.file(resolve(process.cwd(), 'dist', 'index.html'));
      if (await indexFile.exists()) {
        return new Response(indexFile);
      }
    } catch {
      // Index doesn't exist
    }

    return new Response('Not Found', { status: 404 });
  },

  websocket: {
    open: handlePTYOpen,
    message: handlePTYMessage,
    close: handlePTYClose,
  },

  error(error) {
    return new Response(`Server Error: ${error.message}`, { status: 500 });
  },
});

console.log(`[Server] Listening on http://localhost:${PORT}`);
console.log('[Server] Press Ctrl+C to stop');
