import { test, expect, type Page } from '@playwright/test';
import { existsSync, rmSync } from 'fs';
import { join } from 'path';
import { closeWelcomeApp } from '../helpers/docker-helpers';

test.describe.configure({ mode: 'serial' });

const APPS_DIR = join(process.cwd(), 'apps');

function removeAppFromHost(appId: string): void {
  const appDir = join(APPS_DIR, appId);
  if (existsSync(appDir)) rmSync(appDir, { recursive: true, force: true });
}

async function openTerminal(page: Page): Promise<void> {
  const input = page.getByRole('textbox', { name: 'Terminal input' });
  if (await input.isVisible()) return;
  await page.getByRole('button', { name: 'Terminal' }).first().dblclick();
  await expect(input).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(1500);
}

async function typeCommand(page: Page, command: string): Promise<void> {
  const input = page.getByRole('textbox', { name: 'Terminal input' });
  await input.click();
  await page.keyboard.type(command, { delay: 30 });
  await page.keyboard.press('Enter');
}

function stripAnsi(str: string): string {
  const ansiColorPattern = new RegExp('\x1b' + '\\[[0-9;]*m', 'g');
  const ansiOscPattern = new RegExp('\x1b' + '\\][^\x07]*\x07', 'g');
  return str.replace(ansiColorPattern, '').replace(ansiOscPattern, '');
}

async function waitForOutput(page: Page, text: string, timeout = 90000): Promise<void> {
  const xtermRows = page.locator('.xterm-rows');
  await expect(xtermRows).toBeVisible({ timeout: 10000 });

  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    const content = await xtermRows.textContent();
    const cleanContent = stripAnsi(content ?? '');
    if (cleanContent.includes(text)) return;
    await page.waitForTimeout(500);
  }
  throw new Error(`Timeout waiting for output: "${text}"`);
}

async function waitForAppInManifest(page: Page, appId: string, timeout = 120000): Promise<void> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    try {
      const resp = await page.request.get('/dist-apps/apps-manifest.json');
      if (resp.ok()) {
        const manifest = await resp.json();
        if (manifest.apps?.some((app: { id: string }) => app.id === appId)) return;
      }
    } catch {
      // Continue polling
    }
    await page.waitForTimeout(1000);
  }
  throw new Error(`Timeout waiting for app "${appId}" in manifest`);
}

async function waitForAppRemovedFromManifest(
  page: Page,
  appId: string,
  timeout = 60000,
): Promise<void> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    try {
      const resp = await page.request.get('/dist-apps/apps-manifest.json');
      if (resp.ok()) {
        const manifest = await resp.json();
        if (!manifest.apps?.some((app: { id: string }) => app.id === appId)) return;
      }
    } catch {
      // Continue polling
    }
    await page.waitForTimeout(500);
  }
  throw new Error(`Timeout waiting for app "${appId}" removal from manifest`);
}

test.describe('Docker: terminal — zsh initial state', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await closeWelcomeApp(page).catch(() => {});
    await openTerminal(page);
  });

  test('shows zsh prompt without newuser-install wizard', async ({ page }) => {
    const xtermRows = page.locator('.xterm-rows');
    await expect(xtermRows).toBeVisible();

    const content = await xtermRows.textContent();
    expect(content).toBeTruthy();

    expect(content).not.toContain('zsh-newuser-install');
    expect(content).toMatch(/[~%$>#]/);
  });

  test('terminal input is focusable and can receive commands', async ({ page }) => {
    const input = page.getByRole('textbox', { name: 'Terminal input' });
    await expect(input).toBeVisible();
    await input.click();
    await page.keyboard.type('echo "hello"', { delay: 30 });
    await page.keyboard.press('Enter');

    await waitForOutput(page, 'hello', 10000);
  });
});

test.describe.serial('Docker: create-app.sh — all frameworks', () => {
  const appId = 'test-create-app-react';
  const appName = 'Test Create App React';

  test('creates a react app via terminal', async ({ browser }) => {
    removeAppFromHost(appId);

    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    try {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await closeWelcomeApp(page).catch(() => {});
      await openTerminal(page);

      await typeCommand(page, `create-app.sh ${appId} "${appName}"`);
      await waitForOutput(page, 'App created successfully', 180000);

      await waitForAppInManifest(page, appId, 180000);

      const resp = await page.request.get('/dist-apps/apps-manifest.json');
      expect(resp.ok()).toBe(true);
      const manifest = await resp.json();
      const app = manifest.apps.find((a: { id: string }) => a.id === appId);
      expect(app).toBeDefined();
      expect(app.name).toBe(appName);
    } finally {
      await ctx.close();
    }

    removeAppFromHost(appId);
  });
});

test.describe('Docker: app ID validation', () => {
  test('create-app.sh shows usage when called without args', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await closeWelcomeApp(page).catch(() => {});
    await openTerminal(page);
    await page.waitForTimeout(500);

    await typeCommand(page, 'create-app.sh');
    await waitForOutput(page, 'Usage', 10000);

    const xtermRows = page.locator('.xterm-rows');
    expect(await xtermRows.textContent()).toContain('Usage');
  });
});

test.describe.serial('Docker: visual — all frameworks', () => {
  test.describe.serial('Docker: visual — custom app', () => {
    const appId = 'test-custom-app-visual';
    const appName = 'Test custom app Visual';

    test.beforeAll(async ({ browser }) => {
      removeAppFromHost(appId);

      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      try {
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await closeWelcomeApp(page).catch(() => {});
        await openTerminal(page);
        await typeCommand(page, `create-app.sh ${appId} "${appName}"`);
        await waitForOutput(page, 'App created successfully', 180000);
        await waitForAppInManifest(page, appId, 180000);
      } finally {
        await ctx.close();
      }
    });

    test.afterAll(async ({ browser }) => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      try {
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await closeWelcomeApp(page).catch(() => {});
        await openTerminal(page);
        await typeCommand(page, `rm -rf /app/apps/${appId}`);
        await page.waitForTimeout(2000);

        await waitForAppRemovedFromManifest(page, appId, 60000);
      } catch {
        // App may have already been removed
      } finally {
        await ctx.close();
      }

      removeAppFromHost(appId);
    });

    test('custom app appears on desktop after creation', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await closeWelcomeApp(page).catch(() => {});

      const icon = page.getByRole('button', { name: new RegExp(appName, 'i') });
      await expect(icon).toBeVisible({ timeout: 30000 });
    });

    test('custom app window opens and displays content', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await closeWelcomeApp(page).catch(() => {});

      const icon = page.getByRole('button', { name: new RegExp(appName, 'i') });
      await expect(icon).toBeVisible({ timeout: 30000 });
      await icon.dblclick();

      const appWindow = page.locator(`[data-testid="window-${appId}"]`);
      await expect(appWindow).toBeVisible({ timeout: 20000 });

      const appIdText = appWindow.locator(`text=${appId}`).first();
      await expect(appIdText).toBeVisible({ timeout: 10000 });
    });
  });
});

test.describe('Docker: HMR WebSocket', () => {
  test('WebSocket receives ready event on connect', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const events = await page.evaluate(async () => {
      return new Promise<string[]>(resolve => {
        const received: string[] = [];
        const ws = new WebSocket(`ws://${window.location.host}/api/hmr`);

        ws.onopen = () => {
          setTimeout(() => {
            ws.close();
            resolve(received);
          }, 2000);
        };

        ws.onmessage = e => {
          try {
            const data = JSON.parse(e.data as string) as { type: string };
            received.push(data.type);
          } catch {
            // Ignore parse errors
          }
        };

        ws.onerror = () => resolve(received);
        setTimeout(() => resolve(received), 5000);
      });
    });

    expect(events).toContain('ready');
  });
});

test.describe('Docker: manifest endpoint', () => {
  test('apps-manifest.json is accessible', async ({ page }) => {
    await page.goto('/');
    const resp = await page.request.get('/dist-apps/apps-manifest.json');
    expect(resp.ok()).toBe(true);

    const manifest = await resp.json();
    expect(Array.isArray(manifest.apps)).toBe(true);
    expect(manifest).toHaveProperty('version');
    expect(manifest).toHaveProperty('generated');
  });

  test('each app entry has required fields', async ({ page }) => {
    await page.goto('/');
    const resp = await page.request.get('/dist-apps/apps-manifest.json');
    if (!resp.ok()) return;

    const manifest = await resp.json();
    for (const app of manifest.apps as {
      id: string;
      name: string;
      version: string;
      entry: string;
    }[]) {
      expect(app.id).toBeTruthy();
      expect(app.name).toBeTruthy();
      expect(app.version).toBeTruthy();
      expect(app.entry).toBeTruthy();
    }
  });
});
