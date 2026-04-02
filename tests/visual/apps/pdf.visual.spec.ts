import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('PDF Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('PDF viewer window opens with empty state', async ({ page }) => {
    await openAppFromLauncher(page, 'pdf');

    const pdfWindow = page.locator('[data-testid="window-pdf"]');
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });

    // Wait for PDF viewer to render and animations to settle
    await page.waitForTimeout(1500);

    // Should show empty state when no PDF is loaded
    const emptyState = pdfWindow.locator('[data-testid="app-empty-state"]');
    await expect(emptyState).toBeVisible({ timeout: 3000 });

    await expect(pdfWindow).toHaveScreenshot('pdf-empty-state.png', {
      maxDiffPixelRatio: 0.15,
    });
  });

  test('PDF viewer shows controls', async ({ page }) => {
    await openAppFromLauncher(page, 'pdf');

    const pdfWindow = page.locator('[data-testid="window-pdf"]');
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });

    // Check for menubar with PDF controls
    const menuBar = pdfWindow.locator('[role="menubar"]').first();
    await expect(menuBar).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(1000);
    await expect(pdfWindow).toHaveScreenshot('pdf-controls.png', {
      maxDiffPixelRatio: 0.15,
    });
  });

  test('PDF viewer menubar renders correctly', async ({ page }) => {
    await openAppFromLauncher(page, 'pdf');

    const pdfWindow = page.locator('[data-testid="window-pdf"]');
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });

    const menuBar = pdfWindow.locator('[role="menubar"]').first();
    await expect(menuBar).toBeVisible({ timeout: 5000 });

    await expect(menuBar).toHaveScreenshot('pdf-menubar.png', {
      maxDiffPixelRatio: 0.15,
    });
  });

  test('PDF viewer empty state animation', async ({ page }) => {
    await openAppFromLauncher(page, 'pdf');

    const pdfWindow = page.locator('[data-testid="window-pdf"]');
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });

    // Wait for animation to settle
    await page.waitForTimeout(2000);

    const emptyState = pdfWindow.locator('[data-testid="app-empty-state"]');
    await expect(emptyState).toBeVisible({ timeout: 3000 });

    await expect(pdfWindow).toHaveScreenshot('pdf-empty-animation.png', {
      maxDiffPixelRatio: 0.15,
    });
  });
});
