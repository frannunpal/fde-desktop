import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Settings Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('settings window clean state', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });

    const menuBar = settingsWindow.locator('[role="menubar"]').first();
    await expect(menuBar).toBeVisible({ timeout: 5000 });

    await expect(menuBar).toHaveScreenshot('settings-menubar-clean.png');
  });

  test('settings window with dirty indicator', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });

    const wallpaperCard = settingsWindow.locator('text=Wallpaper').first();
    await wallpaperCard.click();
    await page.waitForTimeout(300);

    const wallpaperOption = page
      .locator('[role="button"][aria-label]')
      .filter({ hasText: /.+\.(jpg|png|webp)/i })
      .first();

    if ((await wallpaperOption.count()) > 0) {
      await wallpaperOption.click();
      await page.waitForTimeout(300);

      const menuBar = settingsWindow.locator('[role="menubar"]').first();
      await expect(menuBar).toHaveScreenshot('settings-menubar-dirty.png');
    }
  });
});
