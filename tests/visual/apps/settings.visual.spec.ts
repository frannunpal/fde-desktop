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

  test('wallpaper preview updates after applying placeholder URL', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 10000 });

    // Navigate to Wallpaper section via sidebar (aria-label="Wallpaper")
    await settingsWindow
      .locator('nav[aria-label="Settings sections"] button[aria-label="Wallpaper"]')
      .click();
    await page.waitForTimeout(300);

    // Enter the placeholder URL and apply
    const urlInput = settingsWindow.getByPlaceholder('https://example.com/image.jpg');
    await urlInput.fill('https://placeholdit.com/600x400/dddddd/999999');
    await settingsWindow.getByRole('button', { name: /apply/i }).click();

    // Wait for the preview img to load the new src
    const preview = settingsWindow.locator('img[alt]').first();
    await expect(preview).toHaveAttribute('src', 'https://placeholdit.com/600x400/dddddd/999999');
    await page.waitForTimeout(1500);

    await expect(settingsWindow).toHaveScreenshot('settings-wallpaper-url-applied.png', {
      maxDiffPixels: 100000,
    });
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
