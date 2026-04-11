import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Wallpaper Module Switching', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('default module is gradient', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const wallpaperCard = settingsWindow.locator('text=Wallpaper').first();
    await wallpaperCard.click();

    const gradientLabel = settingsWindow.locator('label:has-text("Gradient")');
    await expect(gradientLabel).toBeVisible({ timeout: 5000 });
  });

  test('switching to static shows static module UI', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const wallpaperCard = settingsWindow.locator('text=Wallpaper').first();
    await wallpaperCard.click();

    const staticLabel = settingsWindow.locator('label:has-text("Static Image")');
    await staticLabel.click();

    const uploadButton = settingsWindow.getByRole('button', { name: /upload/i });
    await expect(uploadButton).toBeVisible({ timeout: 5000 });
  });
});
