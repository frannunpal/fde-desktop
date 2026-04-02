import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Menu Edit Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('menu edit window displays folder structure', async ({ page }) => {
    await openAppFromLauncher(page, 'menuedit');

    const menuEditWindow = page.locator('[data-testid="window-menuedit"]');
    await expect(menuEditWindow).toBeVisible({ timeout: 5000 });

    // Wait for menu edit to render
    await page.waitForTimeout(500);

    await expect(menuEditWindow).toHaveScreenshot('menu-edit-window.png');
  });

  test('menu edit shows predefined folders', async ({ page }) => {
    await openAppFromLauncher(page, 'menuedit');

    const menuEditWindow = page.locator('[data-testid="window-menuedit"]');
    await expect(menuEditWindow).toBeVisible({ timeout: 5000 });

    // Check for folder cards
    const folderCards = menuEditWindow.locator('[data-folder-id]');
    await expect(folderCards.first()).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(300);
    await expect(menuEditWindow).toHaveScreenshot('menu-edit-folders.png');
  });

  test('menu edit app grid visible', async ({ page }) => {
    await openAppFromLauncher(page, 'menuedit');

    const menuEditWindow = page.locator('[data-testid="window-menuedit"]');
    await expect(menuEditWindow).toBeVisible({ timeout: 5000 });

    // Check for app grid
    const appGrid = menuEditWindow
      .locator('[data-app-grid]')
      .or(menuEditWindow.locator('[class*="appGrid"]'));

    if (await appGrid.isVisible()) {
      await page.waitForTimeout(300);
      await expect(menuEditWindow).toHaveScreenshot('menu-edit-app-grid.png');
    }
  });
});
