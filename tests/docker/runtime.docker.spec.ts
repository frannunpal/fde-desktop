import { test, expect } from '@playwright/test';

test.describe('Docker: Runtime Detection', () => {
  test('detects Docker environment', async ({ page }) => {
    await page.goto('/');

    const isDocker = await page.evaluate(() => {
      return (window as unknown as { __FDE_IN_DOCKER__: boolean }).__FDE_IN_DOCKER__;
    });

    expect(isDocker).toBe(true);
  });

  test('runtime API returns correct info', async ({ page }) => {
    const response = await page.request.get('http://localhost:5173/api/runtime');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(data.docker).toBe(true);
    expect(data.workspace).toBe('/app/workspace');
    expect(data.version).toBeDefined();
  });

  test('filesystem API is accessible', async ({ page }) => {
    const response = await page.request.get('http://localhost:5173/api/fs?action=readdir&path=/');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test('filesystem API lists seeded folders', async ({ page }) => {
    const response = await page.request.get('http://localhost:5173/api/fs?action=readdir&path=/');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    const folderNames = data.map((item: { name: string }) => item.name);

    expect(folderNames).toContain('Desktop');
    expect(folderNames).toContain('Documents');
    expect(folderNames).toContain('Images');
    expect(folderNames).toContain('Games');
  });

  test('WebSocket PTY endpoint is available', async ({ page }) => {
    // Test that WebSocket endpoint responds
    const response = await page.request.get('http://localhost:5173/api/pty');
    // WebSocket upgrade returns 426 Upgrade Required or 400
    expect([400, 426, 200]).toContain(response.status());
  });
});
