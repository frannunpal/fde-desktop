import { spawn } from 'bun-pty';
import type { ServerWebSocket } from 'bun';
import type { PTYData } from '../types';

const DEFAULT_SHELL = process.env.SHELL || '/bin/zsh';
const WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';
const DEFAULT_COLS = 80;
const DEFAULT_ROWS = 24;

function sanitizePath(userPath: string): string {
  if (!userPath || userPath === '/') return WORKSPACE_PATH;
  const absolutePath = userPath.startsWith('/') ? userPath : `${WORKSPACE_PATH}/${userPath}`;
  if (!absolutePath.startsWith(WORKSPACE_PATH) && absolutePath !== WORKSPACE_PATH) {
    return WORKSPACE_PATH;
  }
  return absolutePath;
}

function sendJSON(ws: ServerWebSocket<PTYData>, data: unknown): void {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

export function handlePTYOpen(ws: ServerWebSocket<PTYData>): void {
  console.log('[PTY] Client connected, sending ready');
  sendJSON(ws, { type: 'ready', shell: DEFAULT_SHELL, cwd: WORKSPACE_PATH });
}

export async function handlePTYMessage(
  ws: ServerWebSocket<PTYData>,
  message: string | Buffer,
): Promise<void> {
  try {
    const data = typeof message === 'string' ? JSON.parse(message) : null;
    if (!data) return;

    switch (data.type) {
      case 'start': {
        const cwd = sanitizePath(data.cwd || '/');
        const shell = data.shell || DEFAULT_SHELL;
        const cols = data.cols || DEFAULT_COLS;
        const rows = data.rows || DEFAULT_ROWS;

        console.log(`[PTY] Starting shell: ${shell} in ${cwd} (${cols}x${rows})`);

        const ptyProcess = spawn(shell, [], {
          name: 'xterm-256color',
          cols,
          rows,
          cwd,
          env: {
            ...process.env,
            TERM: 'xterm-256color',
            COLORTERM: 'truecolor',
          },
        });

        ws.data.process = ptyProcess;

        // Output directo al WebSocket (sin JSON wrapper)
        ptyProcess.onData((output: string) => {
          if (ws.readyState === 1) {
            ws.send(output);
          }
        });

        ptyProcess.onExit(({ exitCode }) => {
          console.log(`[PTY] Process exited with code ${exitCode}`);
          ws.data.process = null;
          sendJSON(ws, { type: 'exit', code: exitCode });
        });

        console.log('[PTY] PTY created successfully');
        sendJSON(ws, { type: 'started', shell, cwd, cols, rows });
        break;
      }

      case 'input': {
        const process = ws.data.process;
        if (process && typeof data.data === 'string') {
          process.write(data.data);
        }
        break;
      }

      case 'resize': {
        const process = ws.data.process;
        const cols = data.cols || DEFAULT_COLS;
        const rows = data.rows || DEFAULT_ROWS;

        if (process) {
          process.resize(cols, rows);
          console.log(`[PTY] Resized to ${cols}x${rows}`);
        }
        break;
      }

      case 'kill': {
        const process = ws.data.process;
        if (process) {
          process.kill();
          ws.data.process = null;
          sendJSON(ws, { type: 'exit', code: 0 });
          console.log('[PTY] Process killed');
        }
        break;
      }

      default:
        sendJSON(ws, { type: 'error', message: 'Unknown message type' });
    }
  } catch (err) {
    console.error('[PTY] Error:', err);
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    sendJSON(ws, { type: 'error', message: errorMessage });
  }
}

export function handlePTYClose(ws: ServerWebSocket<PTYData>): void {
  console.log('[PTY] Client disconnected');
  const process = ws.data.process;
  if (process) {
    try {
      process.kill();
    } catch {
      // Process may already be dead
    }
    ws.data.process = null;
  }
}
