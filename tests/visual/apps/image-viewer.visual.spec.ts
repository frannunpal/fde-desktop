import { test, expect } from '@playwright/test';
import { closeDefaultPdfWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Image Viewer Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultPdfWindow(page);
  });

  test('image viewer with image loaded', async ({ page }) => {
    const imageIcon = page
      .locator(
        '[role="button"][aria-label*=".jpg"], [role="button"][aria-label*=".png"], [role="button"][aria-label*=".jpeg"]',
      )
      .first();

    if ((await imageIcon.count()) === 0) {
      test.skip();
      return;
    }

    await page.waitForTimeout(500);
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(1000);

    await expect(imageWindow).toHaveScreenshot('image-viewer-loaded.png');
  });

  test('image viewer controls', async ({ page }) => {
    const imageIcon = page
      .locator(
        '[role="button"][aria-label*=".jpg"], [role="button"][aria-label*=".png"], [role="button"][aria-label*=".jpeg"]',
      )
      .first();

    if ((await imageIcon.count()) === 0) {
      test.skip();
      return;
    }

    await page.waitForTimeout(500);
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    const toolbar = imageWindow.locator('nav, [role="toolbar"]').first();
    if ((await toolbar.count()) > 0) {
      await expect(toolbar).toHaveScreenshot('image-viewer-controls.png');
    }
  });
});
