import { spawn, type Subprocess } from 'bun';

const CODE_SERVER_PORT = 9090;
const WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';
const IS_DOCKER = process.env.IN_DOCKER === 'true';

let codeServerProcess: Subprocess | null = null;

interface CodeServerStatus {
  running: boolean;
  port: number;
  pid?: number;
  url?: string;
}

export function getCodeServerStatus(): CodeServerStatus {
  const url = IS_DOCKER ? '/code-server/' : `http://localhost:${CODE_SERVER_PORT}`;
  return {
    running: codeServerProcess !== null,
    port: CODE_SERVER_PORT,
    pid: codeServerProcess?.pid,
    url: codeServerProcess ? url : undefined,
  };
}

export async function startCodeServer(): Promise<{
  success: boolean;
  error?: string;
  url?: string;
}> {
  if (codeServerProcess !== null) {
    const status = getCodeServerStatus();
    return {
      success: true,
      url: status.url,
    };
  }

  try {
    console.log(`[CodeServer] Starting code-server on port ${CODE_SERVER_PORT}...`);

    codeServerProcess = spawn({
      cmd: [
        'code-server',
        '--bind-addr',
        `0.0.0.0:${CODE_SERVER_PORT}`,
        '--auth',
        'none',
        '--disable-getting-started-override',
        WORKSPACE_PATH,
      ],
      cwd: WORKSPACE_PATH,
      env: {
        ...process.env,
        PORT: String(CODE_SERVER_PORT),
      },
      stdout: 'pipe',
      stderr: 'pipe',
    });

    codeServerProcess.exited.then(exitCode => {
      console.log(`[CodeServer] Process exited with code ${exitCode}`);
      codeServerProcess = null;
    });

    // Wait a bit for code-server to start
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check if process is still running
    if (codeServerProcess && !codeServerProcess.killed) {
      console.log(`[CodeServer] Started successfully on port ${CODE_SERVER_PORT}`);
      const status = getCodeServerStatus();
      return {
        success: true,
        url: status.url,
      };
    }

    return {
      success: false,
      error: 'code-server failed to start',
    };
  } catch (err) {
    console.error('[CodeServer] Error starting code-server:', err);
    codeServerProcess = null;
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export async function stopCodeServer(): Promise<{ success: boolean; error?: string }> {
  if (codeServerProcess === null) {
    return { success: true };
  }

  try {
    console.log('[CodeServer] Stopping code-server...');
    codeServerProcess.kill();

    // Wait for process to exit
    let attempts = 0;
    while (codeServerProcess !== null && attempts < 10) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }

    codeServerProcess = null;
    console.log('[CodeServer] Stopped successfully');
    return { success: true };
  } catch (err) {
    console.error('[CodeServer] Error stopping code-server:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

export function handleCodeServerRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;

  if (path === '/api/code-server/start' && req.method === 'POST') {
    return startCodeServer().then(result => Response.json(result));
  }

  if (path === '/api/code-server/stop' && req.method === 'POST') {
    return stopCodeServer().then(result => Response.json(result));
  }

  if (path === '/api/code-server/status' && req.method === 'GET') {
    return Promise.resolve(Response.json(getCodeServerStatus()));
  }

  return Promise.resolve(new Response('Not Found', { status: 404 }));
}
