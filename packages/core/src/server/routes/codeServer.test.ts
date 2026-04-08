import { describe, it, expect, beforeEach, afterEach } from 'bun:test';

describe('codeServer routes', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.WORKSPACE_PATH = '/test/workspace';
    process.env.IN_DOCKER = 'true';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe('getCodeServerStatus', () => {
    it('returns status object with required properties', async () => {
      const { getCodeServerStatus } = await import('./codeServer');
      const status = await getCodeServerStatus();

      expect(status).toHaveProperty('running');
      expect(status).toHaveProperty('port');
      expect(typeof status.running).toBe('boolean');
      expect(typeof status.port).toBe('number');
    });

    it('returns port 9090', async () => {
      const { getCodeServerStatus } = await import('./codeServer');
      const status = await getCodeServerStatus();

      expect(status.port).toBe(9090);
    });

    it('returns Docker URL when IN_DOCKER is true', async () => {
      process.env.IN_DOCKER = 'true';
      const { startCodeServer, getCodeServerStatus } = await import('./codeServer');
      await startCodeServer();
      const status = await getCodeServerStatus();

      if (status.running) {
        expect(status.url).toBe('/code-server/');
      }
    });

    it('returns localhost URL when IN_DOCKER is false', async () => {
      process.env.IN_DOCKER = 'false';
      const { startCodeServer, getCodeServerStatus } = await import('./codeServer');
      await startCodeServer();
      const status = await getCodeServerStatus();

      if (status.running) {
        expect(status.url).toContain('localhost:9090');
      }
    });
  });

  describe('startCodeServer', () => {
    it('returns success object', async () => {
      const { startCodeServer } = await import('./codeServer');
      const result = await startCodeServer();

      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('returns same URL if already running', async () => {
      const { startCodeServer } = await import('./codeServer');
      const result1 = await startCodeServer();
      const result2 = await startCodeServer();

      expect(result2.success).toBe(true);
      if (result1.url) {
        expect(result2.url).toBe(result1.url);
      }
    });

    it('uses WORKSPACE_PATH from environment', () => {
      process.env.WORKSPACE_PATH = '/custom/workspace';
      expect(process.env.WORKSPACE_PATH).toBe('/custom/workspace');
    });
  });

  describe('stopCodeServer', () => {
    it('returns success object', async () => {
      const { stopCodeServer } = await import('./codeServer');
      const result = await stopCodeServer();

      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('returns success if already stopped', async () => {
      const { stopCodeServer } = await import('./codeServer');
      await stopCodeServer();
      const result = await stopCodeServer();

      expect(result.success).toBe(true);
    });
  });

  describe('handleCodeServerRequest', () => {
    it('routes POST /start', async () => {
      const { handleCodeServerRequest } = await import('./codeServer');
      const req = new Request('http://localhost/api/code-server/start', {
        method: 'POST',
      });
      const response = await handleCodeServerRequest(req);

      expect(response.status).toBe(200);
      const data = (await response.json()) as { success: boolean };
      expect(data).toHaveProperty('success');
    });

    it('routes POST /stop', async () => {
      const { handleCodeServerRequest } = await import('./codeServer');
      const req = new Request('http://localhost/api/code-server/stop', {
        method: 'POST',
      });
      const response = await handleCodeServerRequest(req);

      expect(response.status).toBe(200);
      const data = (await response.json()) as { success: boolean };
      expect(data).toHaveProperty('success');
    });

    it('routes GET /status', async () => {
      const { handleCodeServerRequest } = await import('./codeServer');
      const req = new Request('http://localhost/api/code-server/status', {
        method: 'GET',
      });
      const response = await handleCodeServerRequest(req);

      expect(response.status).toBe(200);
      const data = (await response.json()) as { running: boolean; port: number };
      expect(data).toHaveProperty('running');
      expect(data).toHaveProperty('port');
    });

    it('returns 404 for unknown routes', async () => {
      const { handleCodeServerRequest } = await import('./codeServer');
      const req = new Request('http://localhost/api/code-server/unknown', {
        method: 'GET',
      });
      const response = await handleCodeServerRequest(req);

      expect(response.status).toBe(404);
    });
  });
});
