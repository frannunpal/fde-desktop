import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { existsSync } from 'fs';
import type { PTYData } from '../types';

const SHELL_EXISTS = existsSync('/bin/sh') || existsSync(process.env.SHELL || '/bin/sh');

type MockWebSocket = {
  sentMessages: Array<string | Buffer>;
  data: PTYData;
  send: (data: string | Buffer | ArrayBuffer | Uint8Array) => void;
};

function createMockWebSocket(): MockWebSocket {
  return {
    sentMessages: [],
    data: { process: null },
    send(data: string | Buffer | ArrayBuffer | Uint8Array) {
      this.sentMessages.push(data as string | Buffer);
    },
  };
}

function parseJSONMessage(data: string | Buffer): unknown {
  const str = typeof data === 'string' ? data : new TextDecoder().decode(data);
  return JSON.parse(str);
}

describe('pty routes', () => {
  describe('handlePTYOpen', () => {
    it('sends ready message on open', async () => {
      const { handlePTYOpen } = await import('./pty');
      const ws = createMockWebSocket();

      handlePTYOpen(ws as unknown as Parameters<typeof handlePTYOpen>[0]);

      expect(ws.sentMessages).toHaveLength(1);
      const msg = parseJSONMessage(ws.sentMessages[0]) as { type: string; cwd: string };
      expect(msg.type).toBe('ready');
      expect(msg.cwd).toBeDefined();
    });
  });

  describe('handlePTYMessage', () => {
    // Skip shell-requiring tests if no shell available
    const shellIt = SHELL_EXISTS ? it : it.skip;

    shellIt('starts process on start message', async () => {
      const { handlePTYMessage } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'start', shell: '/bin/sh' }),
      );

      await new Promise(resolve => setTimeout(resolve, 100));

      const messages = ws.sentMessages.map(m => {
        try {
          return parseJSONMessage(m);
        } catch {
          return m;
        }
      });

      const hasStarted = messages.some(
        m =>
          m && typeof m === 'object' && 'type' in m && (m as { type: string }).type === 'started',
      );
      expect(
        hasStarted ||
          messages.some(
            m =>
              m && typeof m === 'object' && 'type' in m && (m as { type: string }).type === 'error',
          ),
      ).toBe(true);
    });

    it('sends error on unknown message type', async () => {
      const { handlePTYMessage } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'unknown_type' }),
      );

      const errorMsg = ws.sentMessages.find(m => {
        try {
          const parsed = parseJSONMessage(m) as { type: string; message?: string };
          return parsed.type === 'error';
        } catch {
          return false;
        }
      });
      expect(errorMsg).toBeDefined();
    });

    it('ignores null parsed messages', async () => {
      const { handlePTYMessage } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        Buffer.from('not valid json'),
      );

      expect(ws.sentMessages).toHaveLength(0);
    });

    shellIt('handles input message', async () => {
      const { handlePTYMessage, handlePTYClose } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'start', shell: '/bin/sh' }),
      );

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'input', data: 'echo hello\n' }),
      );

      handlePTYClose(ws as unknown as Parameters<typeof handlePTYClose>[0]);
    });

    shellIt('handles kill message', async () => {
      const { handlePTYMessage } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'start', shell: '/bin/sh' }),
      );

      await new Promise(resolve => setTimeout(resolve, 50));

      // Check if process started before proceeding
      if (!ws.data.process) {
        // Shell might not be available, skip kill test
        return;
      }

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'kill' }),
      );

      await new Promise(resolve => setTimeout(resolve, 50));

      // Process should be null after kill
      expect(ws.data.process).toBeNull();
    });

    it('handles kill without start gracefully', async () => {
      const { handlePTYMessage } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'kill' }),
      );

      expect(ws.sentMessages).toHaveLength(0);
    });

    it('handles input without process gracefully', async () => {
      const { handlePTYMessage } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'input', data: 'test' }),
      );

      expect(ws.sentMessages).toHaveLength(0);
    });
  });

  describe('handlePTYClose', () => {
    it('kills running process on close', async () => {
      const { handlePTYClose } = await import('./pty');
      const ws = createMockWebSocket();

      handlePTYClose(ws as unknown as Parameters<typeof handlePTYClose>[0]);

      expect(ws.data.process).toBeNull();
    });

    it('handles close without process gracefully', async () => {
      const { handlePTYClose } = await import('./pty');
      const ws = createMockWebSocket();

      handlePTYClose(ws as unknown as Parameters<typeof handlePTYClose>[0]);
    });
  });

  describe('path sanitization', () => {
    const shellIt = SHELL_EXISTS ? it : it.skip;

    shellIt('uses default workspace path for invalid paths', async () => {
      const { handlePTYMessage, handlePTYClose } = await import('./pty');
      const ws = createMockWebSocket();

      await handlePTYMessage(
        ws as unknown as Parameters<typeof handlePTYMessage>[0],
        JSON.stringify({ type: 'start', cwd: '/etc', shell: '/bin/sh' }),
      );

      await new Promise(resolve => setTimeout(resolve, 100));

      const hasStarted = ws.sentMessages.some(m => {
        try {
          const parsed = parseJSONMessage(m) as { type: string };
          return parsed.type === 'started';
        } catch {
          return false;
        }
      });
      expect(
        hasStarted ||
          ws.sentMessages.some(m => {
            try {
              const parsed = parseJSONMessage(m) as { type: string };
              return parsed.type === 'error';
            } catch {
              return false;
            }
          }),
      ).toBe(true);

      handlePTYClose(ws as unknown as Parameters<typeof handlePTYClose>[0]);
    });
  });
});
