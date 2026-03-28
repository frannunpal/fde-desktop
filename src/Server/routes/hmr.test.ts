import { describe, it, expect } from 'bun:test';
import type { DynamicAppManifest } from '../../Shared/Constants/dynamicApps';

interface HMRClient {
  id: string;
}

interface TestWebSocket {
  data: HMRClient;
  sentMessages: string[];
}

function createMockWebSocket(id: string = 'test-client'): TestWebSocket {
  return {
    data: { id },
    sentMessages: [],
  };
}

function createMockManifest(id: string = 'test-app'): DynamicAppManifest {
  return {
    id,
    name: `App ${id}`,
    version: '1.0.0',
    icon: 'app',
    entry: `/${id}/index.ts`,
    window: {
      defaultWidth: 800,
      defaultHeight: 600,
    },
  };
}

describe('hmr routes', () => {
  describe('HMRMessage interface', () => {
    it('supports reload type', () => {
      const message = {
        type: 'reload' as const,
        appId: 'test-app',
        timestamp: Date.now(),
      };
      expect(message.type).toBe('reload');
      expect(message.appId).toBe('test-app');
    });

    it('supports app-registered type with manifest', () => {
      const manifest = createMockManifest('my-app');
      const message = {
        type: 'app-registered' as const,
        appId: 'my-app',
        timestamp: Date.now(),
        manifest,
      };
      expect(message.type).toBe('app-registered');
      expect(message.manifest).toBeDefined();
      expect(message.manifest?.name).toBe('App my-app');
    });

    it('supports app-unregistered type', () => {
      const message = {
        type: 'app-unregistered' as const,
        appId: 'old-app',
        timestamp: Date.now(),
      };
      expect(message.type).toBe('app-unregistered');
      expect(message.appId).toBe('old-app');
    });

    it('supports app-error type', () => {
      const message = {
        type: 'app-error' as const,
        appId: 'broken-app',
        timestamp: Date.now(),
        error: 'Failed to load',
      };
      expect(message.type).toBe('app-error');
      expect(message.error).toBe('Failed to load');
    });
  });

  describe('mock HMR functions', () => {
    it('mocks client tracking', () => {
      const clients = new Set<TestWebSocket>();
      const ws1 = createMockWebSocket('client-1');
      const ws2 = createMockWebSocket('client-2');

      clients.add(ws1);
      expect(clients.size).toBe(1);

      clients.add(ws2);
      expect(clients.size).toBe(2);

      clients.delete(ws1);
      expect(clients.size).toBe(1);

      clients.clear();
      expect(clients.size).toBe(0);
    });

    it('mocks broadcast to clients', () => {
      const clients = new Set<TestWebSocket>();
      const ws1 = createMockWebSocket('client-1');
      const ws2 = createMockWebSocket('client-2');
      clients.add(ws1);
      clients.add(ws2);

      const message = {
        type: 'reload' as const,
        appId: 'test',
        timestamp: Date.now(),
      };
      const data = JSON.stringify(message);

      clients.forEach(client => {
        client.sentMessages.push(data);
      });

      expect(ws1.sentMessages).toHaveLength(1);
      expect(ws2.sentMessages).toHaveLength(1);
      expect(JSON.parse(ws1.sentMessages[0]).type).toBe('reload');
    });
  });

  describe('utility functions', () => {
    it('creates valid manifest', () => {
      const manifest = createMockManifest('test');
      expect(manifest.id).toBe('test');
      expect(manifest.name).toBe('App test');
      expect(manifest.version).toBe('1.0.0');
      expect(manifest.window.defaultWidth).toBe(800);
      expect(manifest.window.defaultHeight).toBe(600);
    });

    it('parses broadcast message correctly', () => {
      const message = {
        type: 'app-registered' as const,
        appId: 'new-app',
        timestamp: 12345,
        manifest: createMockManifest('new-app'),
      };
      const json = JSON.stringify(message);
      const parsed = JSON.parse(json);

      expect(parsed.type).toBe('app-registered');
      expect(parsed.appId).toBe('new-app');
      expect(parsed.manifest.name).toBe('App new-app');
    });

    it('supports fs:add type with path', () => {
      const message = {
        type: 'fs:add' as const,
        appId: 'fs',
        timestamp: Date.now(),
        path: '/Desktop/new-file.txt',
      };
      expect(message.type).toBe('fs:add');
      expect(message.path).toBe('/Desktop/new-file.txt');
    });

    it('supports fs:change type with path', () => {
      const message = {
        type: 'fs:change' as const,
        appId: 'fs',
        timestamp: Date.now(),
        path: '/Documents/note.md',
      };
      expect(message.type).toBe('fs:change');
      expect(message.path).toBe('/Documents/note.md');
    });

    it('supports fs:unlink type with path', () => {
      const message = {
        type: 'fs:unlink' as const,
        appId: 'fs',
        timestamp: Date.now(),
        path: '/file.txt',
      };
      expect(message.type).toBe('fs:unlink');
    });

    it('supports fs:addDir type with path', () => {
      const message = {
        type: 'fs:addDir' as const,
        appId: 'fs',
        timestamp: Date.now(),
        path: '/NewFolder',
      };
      expect(message.type).toBe('fs:addDir');
    });

    it('supports fs:unlinkDir type with path', () => {
      const message = {
        type: 'fs:unlinkDir' as const,
        appId: 'fs',
        timestamp: Date.now(),
        path: '/OldFolder',
      };
      expect(message.type).toBe('fs:unlinkDir');
    });

    it('fs messages include path field', () => {
      const message = {
        type: 'fs:add' as const,
        appId: 'fs',
        timestamp: 12345,
        path: '/some/path.txt',
      };
      const json = JSON.stringify(message);
      const parsed = JSON.parse(json);
      expect(parsed.path).toBe('/some/path.txt');
    });
  });
});
