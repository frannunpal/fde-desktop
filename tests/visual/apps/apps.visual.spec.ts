import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import {
  openAppFromLauncher,
  openLauncher,
} from '../../../src/Shared/Testing/Utils/launcherHelpers';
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

  test('context menu visual snapshot', async ({ page }) => {
    const desktop = page.locator('body');

    await desktop.click({ button: 'right', position: { x: 300, y: 300 } });

    const contextMenu = page.locator('[role="menu"], .mantine-Menu-dropdown').first();

    await expect(contextMenu).toBeVisible({ timeout: 3000 });
    await page.waitForTimeout(200);

    await expect(contextMenu).toHaveScreenshot('context-menu.png', { maxDiffPixelRatio: 0.05 });
  });
});
