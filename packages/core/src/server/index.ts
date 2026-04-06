import { serve } from 'bun';
import { resolve } from 'path';
import { handleFSRequest } from './routes/fs';
import { handlePTYOpen, handlePTYMessage, handlePTYClose } from './routes/pty';
import { handleHMROpen, handleHMRClose, handleHMRMessage, broadcastHMREvent } from './routes/hmr';
import { handleCodeServerRequest } from './routes/codeServer';
import { startFsWatcher } from './routes/fsWatcher';
import type { HMRMessage } from './routes/hmr';

export interface FdeServerOptions {
  port?: number;
  workspacePath?: string;
  isDocker?: boolean;
  isDev?: boolean;
}

async function handleAPIRequest(
  req: Request,
  isDocker: boolean,
  workspacePath: string,
): Promise<Response> {
  const url = new URL(req.url);

  if (url.pathname.startsWith('/api/fs')) {
    return handleFSRequest(req);
  }

  if (url.pathname === '/api/runtime') {
    return new Response(
      JSON.stringify({
        docker: isDocker,
        workspace: workspacePath,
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

export function createFdeServer(options: FdeServerOptions = {}): void {
  const port = options.port ?? parseInt(process.env.PORT || '5173', 10);
  const isDocker = options.isDocker ?? process.env.IN_DOCKER === 'true';
  const workspacePath = options.workspacePath ?? process.env.WORKSPACE_PATH ?? '/app/workspace';
  const isDev = options.isDev ?? process.env.NODE_ENV === 'development';

  console.log('[Server] Starting FDE server...');
  console.log(`[Server] Docker mode: ${isDocker}`);
  console.log(`[Server] Development mode: ${isDev}`);
  console.log(`[Server] Workspace: ${workspacePath}`);
  console.log(`[Server] Port: ${port}`);

  serve<{ type: 'pty' | 'hmr'; wsData: unknown }>({
    port,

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
        return handleAPIRequest(req, isDocker, workspacePath);
      }

      // Serve static files - check dist/ first, then public/
      const staticPaths = isDev ? ['dist', 'public'] : ['dist'];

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

  console.log(`[Server] Listening on http://localhost:${port}`);
  console.log('[Server] WebSocket endpoints:');
  console.log('[Server]   - /api/pty (PTY terminal)');
  console.log('[Server]   - /api/hmr (Hot Module Replacement)');
  console.log('[Server] Press Ctrl+C to stop');

  if (isDocker) {
    startFsWatcher(workspacePath).catch(err => {
      console.warn('[Server] Failed to start fs watcher:', err);
    });
  }
}

export function autoStartServer(options?: FdeServerOptions): void {
  if (typeof window !== 'undefined') return;

  const isDocker = process.env.IN_DOCKER === 'true';
  const isElectron = typeof process !== 'undefined' && !!process.versions?.electron;

  if (!isDocker && !isElectron) return;

  createFdeServer(options);
}

if (import.meta.main) {
  createFdeServer();
}
