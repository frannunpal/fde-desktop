import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Taskbar Context Menu E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      for (const db of databases) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
        }
      }
    });

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test.describe('Unified Menu State', () => {
    test('should close window menu when opening launcher menu', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const windowContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /minimize|close/i });
      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      const launcher = page.locator(
        'button[aria-label="App launcher"], button[aria-label="Launcher"]',
      );
      await launcher.click({ button: 'right' });
      await page.waitForTimeout(300);

      const launcherContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /edit launcher|settings/i });
      await expect(launcherContextMenu).toBeVisible({ timeout: 3000 });

      await expect(windowContextMenu).not.toBeVisible();
    });

    test('should close launcher menu when opening window menu', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const launcher = page.locator(
        'button[aria-label="App launcher"], button[aria-label="Launcher"]',
      );
      await launcher.click({ button: 'right' });
      await page.waitForTimeout(300);

      const launcherContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /edit launcher|settings/i });
      await expect(launcherContextMenu).toBeVisible({ timeout: 3000 });

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const windowContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /minimize|close/i });
      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });

      await expect(launcherContextMenu).not.toBeVisible();
    });

    test('should close panel menu when opening window menu', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const systemTray = page.locator('[data-testid="system-tray"]');
      await systemTray.click({ button: 'right' });
      await page.waitForTimeout(300);

      const panelContextMenu = page.locator('[role="menu"]').filter({ hasText: /settings/i });
      await expect(panelContextMenu).toBeVisible({ timeout: 3000 });

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const windowContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /minimize|close/i });
      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });

      await expect(panelContextMenu).not.toBeVisible();
    });

    test('should switch directly between window menus for different windows', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      await openAppFromLauncher(page, 'files');

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      const filesTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Files"]')
        .first();

      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const windowContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /minimize|close/i });
      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });

      await filesTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      await expect(windowContextMenu).not.toBeVisible();
    });
  });

  test.describe('Single Click Behavior', () => {
    test('should open context menu with first click after closing another menu', async ({
      page,
    }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const windowContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /minimize|close/i });
      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      await expect(windowContextMenu).not.toBeVisible();

      const launcher = page.locator(
        'button[aria-label="App launcher"], button[aria-label="Launcher"]',
      );
      await launcher.click({ button: 'right' });
      await page.waitForTimeout(300);

      const launcherContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /edit launcher|settings/i });
      await expect(launcherContextMenu).toBeVisible({ timeout: 3000 });
    });

    test('should open launcher context menu directly without prior menu', async ({ page }) => {
      const launcher = page.locator(
        'button[aria-label="App launcher"], button[aria-label="Launcher"]',
      );
      await launcher.click({ button: 'right' });
      await page.waitForTimeout(300);

      const launcherContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /edit launcher|settings/i });
      await expect(launcherContextMenu).toBeVisible({ timeout: 3000 });
    });

    test('should open window context menu directly on first click', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();

      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const windowContextMenu = page
        .locator('[role="menu"]')
        .filter({ hasText: /minimize|close/i });
      await expect(windowContextMenu).toBeVisible({ timeout: 3000 });
    });
  });

  test.describe('Menu Actions', () => {
    test('should close window from context menu', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const closeOption = page.locator('[role="menuitem"]').filter({ hasText: /close/i });
      await closeOption.click();

      await expect(notepadWindow).not.toBeVisible({ timeout: 3000 });
    });

    test('should minimize window from context menu', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const minimizeOption = page.locator('[role="menuitem"]').filter({ hasText: /minimize/i });
      await minimizeOption.click();

      await expect(notepadWindow).not.toBeVisible({ timeout: 3000 });

      await notepadTaskbarButton.click();
      await expect(notepadWindow).toBeVisible({ timeout: 3000 });
    });

    test('should restore minimized window from context menu', async ({ page }) => {
      await openAppFromLauncher(page, 'notepad');
      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 5000 });

      const minimizeButton = notepadWindow.locator('button[aria-label="Minimize"]');
      await minimizeButton.click();
      await expect(notepadWindow).not.toBeVisible({ timeout: 3000 });

      const notepadTaskbarButton = page
        .locator('[aria-label="Taskbar"]')
        .locator('button[aria-label*="Notepad"]')
        .first();
      await notepadTaskbarButton.click({ button: 'right' });
      await page.waitForTimeout(300);

      const restoreOption = page.locator('[role="menuitem"]').filter({ hasText: /restore/i });
      await restoreOption.click();

      await expect(notepadWindow).toBeVisible({ timeout: 3000 });
    });

    test('should open settings from panel context menu', async ({ page }) => {
      const systemTray = page.locator('[data-testid="system-tray"]');
      await systemTray.click({ button: 'right' });
      await page.waitForTimeout(300);

      const settingsOption = page.locator('[role="menuitem"]').filter({ hasText: /settings/i });
      await expect(settingsOption).toBeVisible({ timeout: 3000 });
      await settingsOption.click();

      const settingsWindow = page.locator('[data-testid="window-settings"]');
      await expect(settingsWindow).toBeVisible({ timeout: 5000 });
    });
  });
});
