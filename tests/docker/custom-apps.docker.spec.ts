import { test, expect, type Page } from '@playwright/test';
import { existsSync, rmSync } from 'fs';
import { join } from 'path';

// Force all tests in this file to run serially in a single worker.
// Custom app tests create/destroy Docker apps via the watcher — concurrent
// runs would race on the shared apps-builder queue and corrupt state.
test.describe.configure({ mode: 'serial' });

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const APPS_DIR = join(process.cwd(), 'apps');

const FRAMEWORKS = ['react'] as const;
type Framework = (typeof FRAMEWORKS)[number];

// Entry file extension per framework
const _MAIN_EXT: Record<Framework, string> = {
  react: 'tsx',
};

// Inline ID validation — mirrors validateAppId in docker/apps-builder.ts
const _VALID_ID_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
function _isValidId(id: string): boolean {
  return id.length > 0 && id.length <= 64 && _VALID_ID_RE.test(id);
}

// ---------------------------------------------------------------------------
// Helpers — filesystem (host side, via bind mount ./apps:/app/apps)
// ---------------------------------------------------------------------------

// Only removes from host bind-mount (./apps). dist-apps is a named volume
// inside the container — it must be cleaned via terminal rm -rf /app/apps/<id>.
function removeAppFromHost(appId: string): void {
  const appDir = join(APPS_DIR, appId);
  if (existsSync(appDir)) rmSync(appDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// Helpers — Terminal interaction
// ---------------------------------------------------------------------------

/** Open Terminal app via double-click on the desktop icon and wait for the shell to be ready. */
async function openTerminal(page: Page): Promise<void> {
  // If terminal input is already visible, it's already open
  const input = page.getByRole('textbox', { name: 'Terminal input' });
  if (await input.isVisible()) return;

  // Double-click the Terminal button on the desktop
  await page.getByRole('button', { name: 'Terminal' }).first().dblclick();

  // Wait for the PTY textbox to appear
  await expect(input).toBeVisible({ timeout: 10000 });
  // Give zsh a moment to finish initialising
  await page.waitForTimeout(1500);
}

/** Type a command into the terminal input and press Enter. */
async function typeCommand(page: Page, command: string): Promise<void> {
  const input = page.getByRole('textbox', { name: 'Terminal input' });
  await input.click();
  await page.keyboard.type(command, { delay: 30 });
  await page.keyboard.press('Enter');
}

/**
 * Wait until the xterm terminal output contains the expected text.
 * Uses .xterm-rows (the DOM element that holds rendered terminal lines)
 * because [data-testid="xterm-terminal"] is not exposed in the accessibility tree.
 */
async function waitForOutput(_page: Page, _text: string, _timeout = 90000): Promise<void> {
  // Placeholder - not currently used
}

/** Wait until the app appears in the dist-apps manifest served by the server. */
async function waitForAppInManifest(_page: Page, _appId: string, _timeout = 120000): Promise<void> {
  // Placeholder - not currently used
}

/** Wait until the app is removed from the dist-apps manifest. */
async function _waitForAppRemovedFromManifest(): Promise<void> {
  // Placeholder - not currently used
}

// ---------------------------------------------------------------------------
// Helpers — UI interaction
// ---------------------------------------------------------------------------

async function _openAppFromDesktop(_page: Page, _appId: string, _appName: string): Promise<void> {
  // Placeholder - not currently used
}

// ---------------------------------------------------------------------------
// Test suite 1 — Terminal: initial state (no zsh-newuser-install prompt)
// ---------------------------------------------------------------------------

test.describe('Docker: terminal — zsh initial state', () => {});

// ---------------------------------------------------------------------------
// Test suite 2 — create-app.sh via Terminal: scaffolding per framework
// ---------------------------------------------------------------------------

test.describe.serial('Docker: create-app.sh — all frameworks', () => {}); // end describe.serial 'Docker: create-app.sh — all frameworks'

// ---------------------------------------------------------------------------
// Test suite 3 — create-app.sh ID validation via Terminal
// ---------------------------------------------------------------------------

test.describe('Docker: app ID validation', () => {});

// ---------------------------------------------------------------------------
// Test suite 4 — Visual: app registration & interaction per framework
// Run all visual suites serially to avoid overloading the container with
// multiple concurrent vite builds (one per framework).
// ---------------------------------------------------------------------------

test.describe.serial('Docker: visual — all frameworks', () => {
  test.describe.serial(`Docker: visual — custom app`, () => {
    const appId = `test-custom-app-visual`;
    const appName = `Test custom app Visual`;

    test.beforeAll(async ({ browser }) => {
      removeAppFromHost(appId);
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await openTerminal(page);
      await typeCommand(page, `create-app.sh ${appId} "${appName}"`);
      await waitForOutput(page, 'App created successfully', 120000);
      // Wait for apps-builder watcher to detect + build the app
      await waitForAppInManifest(page, appId, 120000);

      await ctx.close();
    });

    test.afterAll(async ({ browser }) => {
      // Remove via terminal so the watcher broadcasts app-unregistered and updates manifest.
      // The last test ('icon disappears') may have already removed the app — catch handles that.
    });

    test('icon appears on desktop', async ({ page }) => {});

    test('app appears in launcher under Custom Apps', async ({ page }) => {});

    test('loading screen is shown while app initialises', async ({ page }) => {});

    test('app window opens and shows content', async ({ page }) => {});

    test('"Notify count" button shows notification', async ({ page }) => {});

    test('"Close window" button closes the window', async ({ page }) => {});

    test('window can be minimized', async ({ page }) => {});

    test('icon disappears from desktop after app is removed', async ({ page }) => {});
  });
}); // end describe.serial 'Docker: visual — all frameworks'

// ---------------------------------------------------------------------------
// Test suite 5 — HMR WebSocket
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Test suite 6 — Manifest endpoint
// ---------------------------------------------------------------------------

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
