import { test, expect } from '@playwright/test';

test.describe('Desktop Layout Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Wait for desktop icons to load
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
  });

  test('desktop baseline with icons', async ({ page }) => {
    // Take screenshot of entire desktop
    await expect(page).toHaveScreenshot('desktop-fullpage.png', {
      fullPage: true,
    });
  });

  test('desktop icons visible', async ({ page }) => {
    // Take screenshot of just the desktop area
    const desktopArea = page.locator('[data-testid="desktop-area"]');
    if ((await desktopArea.count()) > 0) {
      await expect(desktopArea).toHaveScreenshot('desktop-icons.png');
    } else {
      // Fallback: take screenshot of the main area
      await expect(page.locator('body')).toHaveScreenshot('desktop-icons-fallback.png');
    }
  });

  test('taskbar visible at bottom', async ({ page }) => {
    const taskbar = page.locator('[aria-label="Taskbar"]');
    await expect(taskbar).toBeVisible();
    await expect(taskbar).toHaveScreenshot('taskbar.png');
  });
});
