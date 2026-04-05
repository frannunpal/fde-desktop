// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';

describe('AppRegistry', () => {
  it('should export userApps object', async () => {
    const { userApps } = await import('./AppRegistry');
    expect(userApps).toBeDefined();
    expect(userApps.welcome).toBeDefined();
    expect(userApps.terminal).toBeDefined();
    expect(userApps.linkedin).toBeDefined();
    expect(userApps.github).toBeDefined();
  });

  it('should have correct app names for user apps', async () => {
    const { userApps } = await import('./AppRegistry');
    expect(userApps.welcome?.appName).toBe('Welcome');
    expect(userApps.terminal?.appName).toBe('Terminal');
    expect(userApps.linkedin?.appName).toBe('LinkedIn');
    expect(userApps.github?.appName).toBe('GitHub');
  });

  it('should mark terminal as lazy', async () => {
    const { userApps } = await import('./AppRegistry');
    expect(userApps.terminal?.isLazy).toBe(true);
  });

  it('should export userApps types', async () => {
    const userApps = (await import('./AppRegistry')).userApps;
    // Verify the structure matches AppRegistryEntry
    expect(userApps.welcome).toHaveProperty('component');
    expect(userApps.welcome).toHaveProperty('appName');
  });
});
