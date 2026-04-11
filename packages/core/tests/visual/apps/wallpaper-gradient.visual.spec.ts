import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Wallpaper Gradient Picker Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('switch to linear shows angle slider', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const wallpaperCard = settingsWindow.locator('text=Wallpaper').first();
    await wallpaperCard.click();

    const gradientRadio = settingsWindow.locator('label:has-text("Gradient")');
    await gradientRadio.click();

    const linearLabel = settingsWindow.locator('label:has-text("Linear")');
    await linearLabel.click();

    const angleSlider = settingsWindow.getByLabel(/angle/i);
    await expect(angleSlider).toBeVisible({ timeout: 5000 });
  });

  test('add noise toggle controls opacity visibility', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const wallpaperCard = settingsWindow.locator('text=Wallpaper').first();
    await wallpaperCard.click();

    const gradientLabel = settingsWindow.locator('label:has-text("Gradient")');
    await gradientLabel.click();

    const noiseSwitch = settingsWindow.locator('label:has-text("Add noise texture")');
    await expect(noiseSwitch.locator('input')).toBeChecked({ timeout: 5000 });

    const noiseOpacity = settingsWindow.locator('text=Noise opacity');
    await expect(noiseOpacity).toBeVisible({ timeout: 5000 });

    await noiseSwitch.click();

    await expect(noiseSwitch.locator('input')).not.toBeChecked();
    await expect(noiseOpacity).not.toBeVisible({ timeout: 5000 });
  });
});
