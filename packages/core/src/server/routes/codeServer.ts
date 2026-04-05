import { spawn, type Subprocess } from 'bun';
import { mkdirSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const CODE_SERVER_PORT = 9090;
const WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';
const IS_DOCKER = process.env.IN_DOCKER === 'true';
const CODE_SERVER_DATA_DIR = join(WORKSPACE_PATH, '.code-server');

let codeServerProcess: Subprocess | null = null;

interface CodeServerStatus {
  running: boolean;
  port: number;
  pid?: number;
  url?: string;
}

async function isPortInUse(port: number): Promise<boolean> {
  try {
    const result = await fetch(`http://localhost:${port}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(1000),
    });
    return result.ok;
  } catch {
    return false;
  }
}

/**
 * Ensure code-server settings.json exists with theme auto-detection enabled.
 * This allows code-server to follow the browser's color scheme (light/dark).
 */
function ensureCodeServerSettings(): void {
  try {
    const userDir = join(CODE_SERVER_DATA_DIR, 'User');
    const settingsPath = join(userDir, 'settings.json');

    if (!existsSync(userDir)) {
      mkdirSync(userDir, { recursive: true });
    }

    // Settings with auto-detection of color scheme
    const settings = {
      'window.autoDetectColorScheme': true,
      'workbench.colorTheme': 'Default Dark Modern',
      'workbench.preferredDarkColorTheme': 'Default Dark Modern',
      'workbench.preferredLightColorTheme': 'Default Light Modern',
    };

    writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    console.log('[CodeServer] Created settings.json with autoDetectColorScheme');
  } catch (err) {
    console.error('[CodeServer] Failed to create settings:', err);
  }
}

export async function getCodeServerStatus(): Promise<CodeServerStatus> {
  const url = IS_DOCKER ? '/code-server/' : `http://localhost:${CODE_SERVER_PORT}`;

  if (codeServerProcess !== null) {
    return {
      running: true,
      port: CODE_SERVER_PORT,
      pid: codeServerProcess.pid,
      url,
    };
  }

  const portInUse = await isPortInUse(CODE_SERVER_PORT);
  return {
    running: portInUse,
    port: CODE_SERVER_PORT,
    url: portInUse ? url : undefined,
  };
}

export async function startCodeServer(): Promise<{
  success: boolean;
  error?: string;
  url?: string;
}> {
  const url = IS_DOCKER ? '/code-server/' : `http://localhost:${CODE_SERVER_PORT}`;

  if (codeServerProcess !== null) {
    return {
      success: true,
      url,
    };
  }

  const portInUse = await isPortInUse(CODE_SERVER_PORT);
  if (portInUse) {
    console.log(
      `[CodeServer] Port ${CODE_SERVER_PORT} already in use, assuming code-server is running`,
    );
    return {
      success: true,
      url,
    };
  }

  try {
    console.log(`[CodeServer] Starting code-server on port ${CODE_SERVER_PORT}...`);

    // Ensure settings.json exists before starting (for theme auto-detection)
    ensureCodeServerSettings();

    codeServerProcess = spawn({
      cmd: [
        'code-server',
        '--bind-addr',
        `0.0.0.0:${CODE_SERVER_PORT}`,
        '--auth',
        'none',
        '--disable-getting-started-override',
        '--user-data-dir',
        CODE_SERVER_DATA_DIR,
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
      return {
        success: true,
        url,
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
    const portInUse = await isPortInUse(CODE_SERVER_PORT);
    if (!portInUse) {
      return { success: true };
    }
    console.log(
      '[CodeServer] Port in use but no process reference - external code-server may be running',
    );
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
    return getCodeServerStatus().then(status => Response.json(status));
  }

  return Promise.resolve(new Response('Not Found', { status: 404 }));
}
