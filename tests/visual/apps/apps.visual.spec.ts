import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { openAppFromLauncher, openLauncher } from '@/Shared/Testing/Utils';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Apps Visual Tests', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('settings app visual snapshot', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    await expect(settingsWindow).toHaveScreenshot('settings-app.png');
  });

  test('files app visual snapshot', async ({ page }) => {
    await openAppFromLauncher(page, 'files');

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    await expect(filesWindow).toHaveScreenshot('files-app.png');
  });

  test('terminal not-supported state (web)', async ({ page }) => {
    // Force browser runtime (not Docker) so terminal shows not-supported state
    await page.addInitScript(() => {
      (window as unknown as { __FDE_IN_DOCKER__: boolean }).__FDE_IN_DOCKER__ = false;
    });
    await openAppFromLauncher(page, 'terminal');

    const terminalWindow = page.locator('[data-testid="window-terminal"]');
    await expect(terminalWindow).toBeVisible({ timeout: 5000 });

    const notSupported = terminalWindow.locator('[data-testid="terminal-not-supported"]');
    await expect(notSupported).toBeVisible({ timeout: 3000 });
    await page.waitForTimeout(500);

    await expect(terminalWindow).toHaveScreenshot('terminal-not-supported.png');
  });

  test('launcher menu visual snapshot', async ({ page }) => {
    await openLauncher(page);

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    await expect(launcherPanel).toHaveScreenshot('launcher-menu.png');
  });

  test('launcher menu with search visual snapshot', async ({ page }) => {
    await openLauncher(page);

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible({ timeout: 5000 });

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('note');
    await page.waitForTimeout(200);

    await expect(launcherPanel).toHaveScreenshot('launcher-search.png');
  });

  test('launcher menu with folders expanded visual snapshot', async ({ page }) => {
    await openLauncher(page);

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    await expect(launcherPanel).toHaveScreenshot('launcher-with-folders.png');
  });

  test('taskbar visual snapshot', async ({ page }) => {
    const taskbar = page.locator('[aria-label="Taskbar"]');
    await expect(taskbar).toBeVisible();

    await expect(taskbar).toHaveScreenshot('taskbar.png');
  });

  test.setTimeout(60000);
  test('context menu visual snapshot', async ({ page }) => {
    // Right-click on desktop area (avoid dock icons)
    const desktop = page.locator('[data-testid="desktop-area"]');
    if (await desktop.isVisible().catch(() => false)) {
      const box = await desktop.boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width - 50, box.y + 50, { button: 'right' });
      } else {
        await page.mouse.click(300, 300, { button: 'right' });
      }
    } else {
      await page.mouse.click(300, 300, { button: 'right' });
    }

    const contextMenu = page
      .locator('.mantine-Menu-dropdown, [role="menu"], [data-menu-id]')
      .first();

    await expect(contextMenu).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    await expect(contextMenu).toHaveScreenshot('context-menu.png', { maxDiffPixelRatio: 0.05 });
  });
});
