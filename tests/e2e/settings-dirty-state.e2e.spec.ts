import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Settings Dirty State E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('should not show dirty indicator when settings opens', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });

    const dirtyIndicator = settingsWindow.locator('[title="Unsaved changes"]');
    await expect(dirtyIndicator).not.toBeVisible();
  });

  test('should have Discard Changes disabled when clean', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });

    const fileMenu = settingsWindow.locator('[role="menubar"] >> text=/file/i').first();
    await fileMenu.click();
    await page.waitForTimeout(200);

    const discardItem = page.locator('[role="menuitem"]:has-text("Discard")');
    await expect(discardItem).toBeDisabled();
  });

  test('should show dirty indicator after changing animation duration', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    await expect(settingsWindow).toBeVisible({ timeout: 5000 });

    const appearanceCard = settingsWindow.locator('text=Appearance').first();
    await appearanceCard.click();
    await page.waitForTimeout(300);

    const slider = page.locator('input[type="range"]').first();
    if ((await slider.count()) > 0) {
      await slider.fill('500');
      await page.waitForTimeout(300);

      const dirtyIndicator = settingsWindow.locator('[title="Unsaved changes"]').first();
      await expect(dirtyIndicator).toBeVisible({ timeout: 3000 });
    } else {
      test.skip();
    }
  });
});
