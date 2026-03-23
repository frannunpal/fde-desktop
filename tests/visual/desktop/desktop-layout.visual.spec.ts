import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Desktop Layout Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('desktop baseline with icons', async ({ page }) => {
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('desktop-baseline.png');
  });

  test('desktop icons visible', async ({ page }) => {
    const icons = page.locator('[role="button"][aria-label]');
    const count = await icons.count();
    expect(count).toBeGreaterThan(0);
    await expect(icons.first()).toHaveScreenshot('desktop-icon.png');
  });

  test('taskbar visible at bottom', async ({ page }) => {
    const taskbar = page.locator('[aria-label="Taskbar"]');
    await expect(taskbar).toBeVisible();
    await expect(taskbar).toHaveScreenshot('taskbar-bottom.png');
  });
});
