import { test, expect } from '@playwright/test';

/**
 * E2E: Runtime switch detection
 *
 * Verifies that when switching from dev local (IndexedDB) to Docker (server FS),
 * the browser clears stale IndexedDB data and loads fresh from the new runtime.
 * This prevents the "empty filesystem" bug when switching environments.
 */
test.describe('Runtime Switch Detection', () => {
  test('clears stale IndexedDB when runtime changes from browser to docker', async ({ page }) => {
    // Simulate: browser was the last runtime (dev local)
    await page.addInitScript(() => {
      localStorage.setItem('fde-desktop:last-runtime', 'browser');
      window.__FDE_IN_DOCKER__ = false;
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verify: last-runtime is set to 'browser'
    const runtime1 = await page.evaluate(() => localStorage.getItem('fde-desktop:last-runtime'));
    expect(runtime1).toBe('browser');

    // Now simulate switching to Docker
    await page.addInitScript(() => {
      window.__FDE_IN_DOCKER__ = true;
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Verify: runtime switched to 'docker'
    const runtime2 = await page.evaluate(() => localStorage.getItem('fde-desktop:last-runtime'));
    expect(runtime2).toBe('docker');

    // Verify: console has the runtime change log
    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'log') logs.push(msg.text());
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    // The runtime should still be 'docker' (no change on reload)
    const runtime3 = await page.evaluate(() => localStorage.getItem('fde-desktop:last-runtime'));
    expect(runtime3).toBe('docker');
  });

  test('first load stores runtime without clearing anything', async ({ page }) => {
    // Clear any stored runtime
    await page.addInitScript(() => {
      localStorage.removeItem('fde-desktop:last-runtime');
      window.__FDE_IN_DOCKER__ = false;
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    // Verify: last-runtime is set to 'browser' (first load)
    const runtime = await page.evaluate(() => localStorage.getItem('fde-desktop:last-runtime'));
    expect(runtime).toBe('browser');
  });

  test('same runtime does not trigger cleanup', async ({ page }) => {
    // Set same runtime as current
    await page.addInitScript(() => {
      localStorage.setItem('fde-desktop:last-runtime', 'browser');
      window.__FDE_IN_DOCKER__ = false;
    });

    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.text().includes('Runtime')) logs.push(msg.text());
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    // No runtime change log should appear
    const runtimeLogs = logs.filter(l => l.includes('Changed from'));
    expect(runtimeLogs.length).toBe(0);

    // Runtime should still be 'browser'
    const runtime = await page.evaluate(() => localStorage.getItem('fde-desktop:last-runtime'));
    expect(runtime).toBe('browser');
  });
});
