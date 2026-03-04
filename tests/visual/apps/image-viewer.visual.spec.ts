import { test, expect } from '@playwright/test';

test.describe('Image Viewer Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('image viewer with image loaded', async ({ page }) => {
    // Find an image file icon on desktop
    const imageIcon = page
      .locator('[aria-label*=".jpg"], [aria-label*=".png"], [aria-label*=".jpeg"]')
      .first();

    if ((await imageIcon.count()) > 0) {
      await imageIcon.dblclick();

      // Wait for image to load
      await page.waitForTimeout(1500);

      const imageWindow = page
        .locator('[data-testid="window-image-viewer"], [aria-label*="Image"]')
        .first();
      await expect(imageWindow).toHaveScreenshot('image-viewer-loaded.png');
    } else {
      test.skip();
    }
  });

  test('image viewer controls', async ({ page }) => {
    const imageIcon = page
      .locator('[aria-label*=".jpg"], [aria-label*=".png"], [aria-label*=".jpeg"]')
      .first();

    if ((await imageIcon.count()) > 0) {
      await imageIcon.dblclick();

      await page.waitForSelector('[data-testid="window-image-viewer"], [aria-label*="Image"]', {
        timeout: 5000,
      });

      // Look for zoom controls
      const controls = page
        .locator('[data-testid="window-image-viewer"], [aria-label*="Image"]')
        .first()
        .locator('button, [role="button"]');

      if ((await controls.count()) > 0) {
        await expect(controls.first()).toHaveScreenshot('image-viewer-controls.png');
      }
    } else {
      test.skip();
    }
  });
});
