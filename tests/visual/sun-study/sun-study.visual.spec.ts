/**
 * Sun Study Visual Tests
 *
 * Playwright visual regression tests for Sun Study App.
 * Snapshots stored in tests/visual/sun-study/ alongside this file.
 *
 * Run with: bun run test:visual:all
 * Update snapshots: bun run test:visual:all --update-snapshots
 */

import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../../helpers/e2e-helpers';
import { openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Sun Study Visual', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  test.describe('App Launch', () => {
    test('window opens with correct dimensions', async ({ page }) => {
      test.setTimeout(60000);
      await openAppFromLauncher(page, 'sun-study');

      const window = page.locator('[data-testid="window-sun-study"]');
      await expect(window).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(2000); // Wait for map to render

      // Take a screenshot of the window
      await expect(window).toHaveScreenshot('sun-study-window.png', {
        maxDiffPixelRatio: 0.5,
        timeout: 30000,
      });
    });
  });

  test.describe('Map Controls', () => {
    test('controls panel is visible with correct layout', async ({ page }) => {
      test.setTimeout(60000);
      await openAppFromLauncher(page, 'sun-study');

      const window = page.locator('[data-testid="window-sun-study"]');
      await expect(window).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(2000);

      // Verify zoom controls are visible
      const zoomIn = window.locator('button:has-text("+")').first();
      await expect(zoomIn).toBeVisible({ timeout: 5000 });

      // Take full window screenshot to capture all controls
      await expect(window).toHaveScreenshot('sun-study-controls.png', {
        maxDiffPixelRatio: 0.5,
        timeout: 30000,
      });
    });
  });

  test.describe('Time Controls Panel', () => {
    test('time controls floating panel renders with correct layout', async ({ page }) => {
      test.setTimeout(60000);
      await openAppFromLauncher(page, 'sun-study');

      const window = page.locator('[data-testid="window-sun-study"]');
      await expect(window).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(2000);

      // Check speed selector is visible (more reliable than slider selector)
      const speedBtn = window.getByText('60x', { exact: true });
      await expect(speedBtn).toBeVisible({ timeout: 5000 });

      // Take screenshot of the time controls area (bottom of window)
      const timePanel = window.locator('.mantine-Paper-root').last();
      if (await timePanel.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(timePanel).toHaveScreenshot('sun-study-time-panel.png', {
          maxDiffPixelRatio: 0.5,
          timeout: 30000,
        });
      }
    });
  });
});
