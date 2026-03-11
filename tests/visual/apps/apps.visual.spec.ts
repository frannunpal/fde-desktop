import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Apps Visual Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('settings app visual snapshot', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const settingsButton = page.getByRole('menuitem', { name: /settings/i });

    // TODO: FIX THIS - Settings may not be available in launcher
    await expect(settingsButton).toBeVisible({ timeout: 3000 });

    await settingsButton.click();

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    await expect(settingsWindow).toHaveScreenshot('settings-app.png');
  });

  test('files app visual snapshot', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    await expect(filesWindow).toHaveScreenshot('files-app.png');
  });

  test.skip('terminal app visual snapshot', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const terminalButton = page.getByRole('menuitem', { name: /terminal/i });
    await terminalButton.click();

    const terminalWindow = page.locator('[data-testid="window-terminal"]');
    await expect(terminalWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    // Verify AppEmptyState is shown
    const emptyState = terminalWindow.locator('[data-testid="app-empty-state"]');
    await expect(emptyState).toBeVisible({ timeout: 3000 });

    await expect(terminalWindow).toHaveScreenshot('terminal-app.png');
  });

  test('launcher menu visual snapshot', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    await expect(launcherPanel).toHaveScreenshot('launcher-menu.png');
  });

  test('taskbar visual snapshot', async ({ page }) => {
    const taskbar = page.locator('[aria-label="Taskbar"]');
    await expect(taskbar).toBeVisible();

    await expect(taskbar).toHaveScreenshot('taskbar.png');
  });

  test.skip('context menu visual snapshot', async ({ page }) => {
    // TODO: Enable when context menu visual snapshot is testable
    // Context menu positioning makes it difficult to capture consistently
    const desktop = page.locator('body');

    await desktop.click({ button: 'right', position: { x: 300, y: 300 } });

    const contextMenu = page.locator('[role="menu"], .mantine-Menu-dropdown').first();

    // TODO: FIX THIS - Context menu may not appear on desktop in current implementation
    await expect(contextMenu).toBeVisible({ timeout: 3000 });
    await page.waitForTimeout(200);

    await expect(contextMenu).toHaveScreenshot('context-menu.png');
  });
});
