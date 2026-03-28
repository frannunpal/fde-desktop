import { serve } from 'bun';
import { resolve } from 'path';
import { handleFSRequest } from './routes/fs';
import { handlePTYOpen, handlePTYMessage, handlePTYClose } from './routes/pty';
import { handleHMROpen, handleHMRClose, handleHMRMessage, broadcastHMREvent } from './routes/hmr';
import { handleCodeServerRequest } from './routes/codeServer';
import { startFsWatcher } from './routes/fsWatcher';
import type { HMRMessage } from './routes/hmr';

const PORT = parseInt(process.env.PORT || '5173', 10);
const IS_DOCKER = process.env.IN_DOCKER === 'true';
const WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';
const IS_DEV = process.env.NODE_ENV === 'development';

console.log('[Server] Starting fran-desktop server...');
console.log(`[Server] Docker mode: ${IS_DOCKER}`);
console.log(`[Server] Development mode: ${IS_DEV}`);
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

  if (url.pathname === '/api/shell') {
    const defaultShell = process.env.SHELL || '/bin/zsh';
    const availableShells = ['/bin/sh', '/bin/zsh', '/bin/bash'].filter(() => true);
    return new Response(
      JSON.stringify({
        default: availableShells.includes(defaultShell) ? defaultShell : '/bin/sh',
        available: availableShells,
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  // HMR broadcast endpoint (called by apps-builder)
  if (url.pathname === '/api/hmr/broadcast' && req.method === 'POST') {
    try {
      const body = await req.json();
      broadcastHMREvent(body as HMRMessage);
      return new Response('OK', { status: 200 });
    } catch (err) {
      console.error('[Server] HMR broadcast error:', err);
      return new Response('Bad Request', { status: 400 });
    }
  }

  // Code-server management endpoints
  if (url.pathname.startsWith('/api/code-server')) {
    return handleCodeServerRequest(req);
  }

  return new Response('Not Found', { status: 404 });
}

serve<{ type: 'pty' | 'hmr'; wsData: unknown }>({
  port: PORT,

  async fetch(req, server) {
    const url = new URL(req.url);

    // WebSocket for PTY
    if (url.pathname === '/api/pty') {
      const upgraded = server.upgrade(req, {
        data: { type: 'pty' as const, wsData: { process: null } },
      });
      if (!upgraded) {
        return new Response('WebSocket upgrade failed', { status: 400 });
      }
      return undefined;
    }

    // WebSocket for HMR
    if (url.pathname === '/api/hmr') {
      const upgraded = server.upgrade(req, {
        data: { type: 'hmr' as const, wsData: { id: crypto.randomUUID() } },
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

    // Serve static files - check dist/ first, then public/
    const staticPaths = IS_DEV ? ['dist', 'public'] : ['dist'];

    for (const dir of staticPaths) {
      const staticPath = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const filePath = resolve(process.cwd(), dir, staticPath);

      try {
        const file = Bun.file(filePath);
        if (await file.exists()) {
          return new Response(file);
        }
      } catch {
        // File doesn't exist, try next directory
      }
    }

    // SPA fallback - serve index.html for client-side routing
    for (const dir of staticPaths) {
      try {
        const indexFile = Bun.file(resolve(process.cwd(), dir, 'index.html'));
        if (await indexFile.exists()) {
          return new Response(indexFile);
        }
      } catch {
        // Index doesn't exist
      }
    }

    return new Response('Not Found', { status: 404 });
  },

  websocket: {
    open(ws) {
      if (ws.data.type === 'pty') {
        handlePTYOpen(ws as unknown as Parameters<typeof handlePTYOpen>[0]);
      } else {
        handleHMROpen(ws as unknown as Parameters<typeof handleHMROpen>[0]);
      }
    },
    message(ws, message) {
      if (ws.data.type === 'pty') {
        handlePTYMessage(ws as unknown as Parameters<typeof handlePTYMessage>[0], message);
      } else {
        handleHMRMessage(ws as unknown as Parameters<typeof handleHMRMessage>[0], message);
      }
    },
    close(ws) {
      if (ws.data.type === 'pty') {
        handlePTYClose(ws as unknown as Parameters<typeof handlePTYClose>[0]);
      } else {
        handleHMRClose(ws as unknown as Parameters<typeof handleHMRClose>[0]);
      }
    },
  },

  error(error) {
    return new Response(`Server Error: ${error.message}`, { status: 500 });
  },
});

console.log(`[Server] Listening on http://localhost:${PORT}`);
console.log('[Server] WebSocket endpoints:');
console.log('[Server]   - /api/pty (PTY terminal)');
console.log('[Server]   - /api/hmr (Hot Module Replacement)');
console.log('[Server] Press Ctrl+C to stop');

if (IS_DOCKER) {
  startFsWatcher(WORKSPACE_PATH).catch(err => {
    console.warn('[Server] Failed to start fs watcher:', err);
  });
}
