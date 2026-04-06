// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';

describe('AppRegistry', () => {
  it('should export userApps object', async () => {
    const { userApps } = await import('./AppRegistry');
    expect(userApps).toBeDefined();
    expect(userApps.welcome).toBeDefined();
    expect(userApps.linkedin).toBeDefined();
    expect(userApps.github).toBeDefined();
  });

  it('should have correct app names for user apps', async () => {
    const { userApps } = await import('./AppRegistry');
    expect(userApps.welcome?.appName).toBe('Welcome');
    expect(userApps.linkedin?.appName).toBe('LinkedIn');
    expect(userApps.github?.appName).toBe('GitHub');
  });

  it('should not include core apps (terminal, code-server)', async () => {
    const { userApps } = await import('./AppRegistry');
    expect(userApps.terminal).toBeUndefined();
    expect(userApps['code-server']).toBeUndefined();
  });

  it('should export userApps types', async () => {
    const userApps = (await import('./AppRegistry')).userApps;
    const welcome = userApps.welcome;
    expect(welcome).toHaveProperty('appName');
    expect(welcome?.component ?? welcome?.loader).toBeDefined();
  });
});
