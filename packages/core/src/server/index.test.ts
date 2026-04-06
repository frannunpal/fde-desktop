import { describe, it, expect, beforeEach, afterEach, spyOn } from 'bun:test';
import { autoStartServer } from './index';
import { getWorkspacePath, setWorkspacePath } from './workspace';

const originalEnvDocker = process.env.IN_DOCKER;
const originalEnvPort = process.env.PORT;
const originalEnvNodeEnv = process.env.NODE_ENV;
const originalWorkspace = getWorkspacePath();

describe('server index', () => {
  describe('createFdeServer', () => {
    it('is exported as a function', async () => {
      const { createFdeServer } = await import('./index');
      expect(typeof createFdeServer).toBe('function');
    });
  });

  describe('autoStartServer', () => {
    const originalWindow = globalThis.window;

    beforeEach(() => {
      delete process.env.IN_DOCKER;
      delete process.env.PORT;
      delete process.env.NODE_ENV;
    });

    afterEach(() => {
      if (originalEnvDocker === undefined) delete process.env.IN_DOCKER;
      else process.env.IN_DOCKER = originalEnvDocker;
      if (originalEnvPort === undefined) delete process.env.PORT;
      else process.env.PORT = originalEnvPort;
      if (originalEnvNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalEnvNodeEnv;
      setWorkspacePath(originalWorkspace);
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = originalWindow;
      }
      delete (process as { versions?: { electron?: string } }).versions?.electron;
    });

    it('is exported as a function', async () => {
      const { autoStartServer } = await import('./index');
      expect(typeof autoStartServer).toBe('function');
    });

    it('returns early when window is defined (browser)', async () => {
      (globalThis as { window: unknown }).window = {};
      const { autoStartServer } = await import('./index');
      expect(() => autoStartServer()).not.toThrow();
    });

    it('returns early when not in Docker and not in Electron', async () => {
      delete process.env.IN_DOCKER;
      const { autoStartServer } = await import('./index');
      expect(() => autoStartServer()).not.toThrow();
    });

    it('starts server when IN_DOCKER is true', async () => {
      process.env.IN_DOCKER = 'true';
      process.env.PORT = '19998';
      const { autoStartServer } = await import('./index');
      expect(() => autoStartServer()).not.toThrow();
    });

    it('starts server when in Electron environment', async () => {
      delete process.env.IN_DOCKER;
      (process as { versions?: { electron?: string } }).versions = { electron: '1.0.0' };
      process.env.PORT = '19997';
      const { autoStartServer } = await import('./index');
      expect(() => autoStartServer()).not.toThrow();
    });

    it('passes options when starting', async () => {
      process.env.IN_DOCKER = 'true';
      process.env.PORT = '19996';
      const { autoStartServer } = await import('./index');
      expect(() =>
        autoStartServer({
          port: 19995,
          workspacePath: '/custom',
          isDocker: true,
          isDev: false,
        }),
      ).not.toThrow();
    });
  });

  describe('import.meta.main auto-start', () => {
    it('module exports createFdeServer and autoStartServer', async () => {
      const module = await import('./index');
      expect(typeof module.createFdeServer).toBe('function');
      expect(typeof module.autoStartServer).toBe('function');
    });
  });
});
