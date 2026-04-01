import { test, expect } from '@playwright/test';

test.describe.serial('Docker: Code Server', () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/stop').catch(() => {});
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('GET /api/code-server/status returns initial state (not running)', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/stop');

    const response = await page.request.get('http://localhost:5173/api/code-server/status');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(data).toHaveProperty('running');
    expect(data).toHaveProperty('port');
    expect(data.port).toBe(9090);
  });

  test('POST /api/code-server/start starts code-server', async ({ page }) => {
    const response = await page.request.post('http://localhost:5173/api/code-server/start');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.url).toBeDefined();
  });

  test('POST /api/code-server/start returns correct URL', async ({ page }) => {
    const response = await page.request.post('http://localhost:5173/api/code-server/start');
    const data = await response.json();

    expect(data.success).toBe(true);
    expect(data.url).toContain('/code-server/');
  });

  test('GET /api/code-server/status returns running after start', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/start');

    const response = await page.request.get('http://localhost:5173/api/code-server/status');
    const data = await response.json();

    expect(data.running).toBe(true);
    expect(data.pid).toBeDefined();
  });

  test('POST /api/code-server/stop stops code-server', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/start');

    const response = await page.request.post('http://localhost:5173/api/code-server/stop');
    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(data.success).toBe(true);
  });

  test('GET /api/code-server/status returns not running after stop', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/start');
    await page.request.post('http://localhost:5173/api/code-server/stop');

    const response = await page.request.get('http://localhost:5173/api/code-server/status');
    const data = await response.json();

    expect(data.running).toBe(false);
  });

  test('POST /api/code-server/start returns existing URL if already running', async ({ page }) => {
    const response1 = await page.request.post('http://localhost:5173/api/code-server/start');
    const data1 = await response1.json();

    const response2 = await page.request.post('http://localhost:5173/api/code-server/start');
    const data2 = await response2.json();

    expect(data2.success).toBe(true);
    expect(data2.url).toBe(data1.url);

    await page.request.post('http://localhost:5173/api/code-server/stop');
  });

  test('nginx proxy /code-server/ returns 502 when not running', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/stop');

    const response = await page.request.get('http://localhost:5173/code-server/', {
      failOnStatusCode: false,
    });

    expect([502, 503, 504]).toContain(response.status());
  });

  test('nginx proxy /code-server/ works when code-server is running', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/start');

    await page.waitForTimeout(2000);

    const response = await page.request.get('http://localhost:5173/code-server/', {
      failOnStatusCode: false,
    });

    expect(response.status()).toBe(200);

    await page.request.post('http://localhost:5173/api/code-server/stop');
  });

  test('POST /api/code-server/start creates settings.json', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/start');

    const response = await page.request.get(
      'http://localhost:5173/api/fs?action=file&path=/.code-server/User/settings.json',
    );
    expect(response.ok()).toBe(true);

    const settings = await response.json();
    expect(settings['window.autoDetectColorScheme']).toBe(true);

    await page.request.post('http://localhost:5173/api/code-server/stop');
  });

  test('settings.json contains autoDetectColorScheme', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/code-server/start');

    await page.waitForTimeout(1000);

    const response = await page.request.get(
      'http://localhost:5173/api/fs?action=file&path=/.code-server/User/settings.json',
    );

    expect(response.ok()).toBe(true);

    const settings = await response.json();
    expect(settings['window.autoDetectColorScheme']).toBe(true);
    expect(settings['workbench.colorTheme']).toBeDefined();

    await page.request.post('http://localhost:5173/api/code-server/stop');
  });
});
