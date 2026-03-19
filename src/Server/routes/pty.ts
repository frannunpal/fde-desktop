import { spawn } from 'bun';
import type { ServerWebSocket, FileSink as BunFileSink } from 'bun';
import type { PTYData } from '../types';

const SHELL = process.env.SHELL || '/bin/sh';
const WORKSPACE_PATH = process.env.WORKSPACE_PATH || '/app/workspace';

function sanitizePath(userPath: string): string {
  if (!userPath || userPath === '/') return WORKSPACE_PATH;

  const absolutePath = userPath.startsWith('/') ? userPath : `${WORKSPACE_PATH}/${userPath}`;

  if (!absolutePath.startsWith(WORKSPACE_PATH) && absolutePath !== WORKSPACE_PATH) {
    return WORKSPACE_PATH;
  }

  return absolutePath;
}

export function handlePTYOpen(ws: ServerWebSocket<PTYData>): void {
  ws.send(JSON.stringify({ type: 'ready', cwd: WORKSPACE_PATH }));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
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

        const ptyProcess = spawn({
          cmd: [data.shell || SHELL],
          cwd,
          stdin: 'pipe',
          stdout: 'pipe',
          stderr: 'pipe',
          env: {
            ...process.env,
            TERM: 'xterm-256color',
            COLORTERM: 'truecolor',
          },
        });

        ws.data.process = ptyProcess;

        const stdoutReader = ptyProcess.stdout.getReader();
        const stderrReader = ptyProcess.stderr.getReader();

        (async () => {
          while (true) {
            const { done, value } = await stdoutReader.read();
            if (done) break;
            ws.send(value);
          }
        })();

        (async () => {
          while (true) {
            const { done, value } = await stderrReader.read();
            if (done) break;
            ws.send(value);
          }
        })();

        ws.send(JSON.stringify({ type: 'started', cwd }));
        break;
      }

      case 'input': {
        const process = ws.data.process;
        if (process?.stdin) {
          const encoder = new TextEncoder();
          const stdin = process.stdin as BunFileSink;
          stdin.write(encoder.encode(data.data));
        }
        break;
      }

      case 'kill': {
        const process = ws.data.process;
        if (process) {
          process.kill();
          ws.data.process = null;
          ws.send(JSON.stringify({ type: 'exit', code: 0 }));
        }
        break;
      }

      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    ws.send(JSON.stringify({ type: 'error', message }));
  }
}

export function handlePTYClose(ws: ServerWebSocket<PTYData>): void {
  const process = ws.data.process;
  if (process) {
    process.kill();
    ws.data.process = null;
  }
}
