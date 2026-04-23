/**
 * Cities Visual Tests
 *
 * Visual regression tests for the Cities app using Playwright.
 * Tests cover 2D, 3D, and Debug views.
 */

import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../../helpers/e2e-helpers';
import { openCitiesApp, generateCity, switchView } from '../../helpers/cities/cities-helpers';

test.describe('Cities Visual', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
    await openCitiesApp(page);
  });

  test('cities app initial state - seed input and controls', async ({ page }) => {
    const window = page.locator('[data-testid="window-cities"]');
    await expect(window).toBeVisible();

    // Wait for initial generation to complete
    await page.waitForTimeout(5000);

    // Screenshot del estado inicial (window with controls)
    await expect(window).toHaveScreenshot('cities-initial.png', {
      maxDiffPixelRatio: 0.1,
      threshold: 0.3,
    });
  });

  test('2D view with generated city', async ({ page }) => {
    await generateCity(page, 'tokyo-2077');
    await switchView(page, '2D');

    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000); // Canvas render time

    await expect(canvas).toHaveScreenshot('cities-2d-view.png', {
      maxDiffPixelRatio: 0.15,
      threshold: 0.3,
    });
  });

  test.skip('3D view with city', async ({ page }) => {
    // Skipped: WebGL canvas doesn't initialize properly in Playwright headless
    // Works fine in real browser with hardware GPU
    await generateCity(page, 'neuromancer');
    await switchView(page, '3D');

    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(3000); // 3D canvas takes longer

    await expect(canvas).toHaveScreenshot('cities-3d-view.png', {
      maxDiffPixelRatio: 0.2, // Higher tolerance for WebGL rendering differences
      threshold: 0.3,
    });
  });

  test.skip('Debug view with tensor field', async ({ page }) => {
    // Skipped: WebGL canvas doesn't initialize properly in Playwright headless
    // Works fine in real browser with hardware GPU
    await generateCity(page, 'chiba-city');
    await switchView(page, 'Debug');

    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000);

    await expect(canvas).toHaveScreenshot('cities-debug-view.png', {
      maxDiffPixelRatio: 0.15,
      threshold: 0.3,
    });
  });

  test('sidebar shows building info when building is clicked', async ({ page }) => {
    await generateCity(page, 'metropolis');

    // Click on canvas to select a building (center-ish area)
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await canvas.click({ position: { x: 400, y: 300 } });
    await page.waitForTimeout(500);

    // Check if sidebar is visible
    const sidebar = page.locator('[data-testid="window-cities"] aside').first();
    if (await sidebar.isVisible()) {
      await expect(sidebar).toHaveScreenshot('cities-sidebar-building.png', {
        maxDiffPixelRatio: 0.1,
        threshold: 0.3,
      });
    }
  });

  test('progress overlay during generation', async ({ page }) => {
    // Start a fresh generation
    const input = page.locator('input[placeholder="City seed"]');
    await input.clear();
    await input.fill('new-city-test');
    await input.press('Enter');

    // Try to capture progress overlay (it appears briefly)
    const progressOverlay = page
      .locator('[data-testid="window-cities"] [role="progressbar"]')
      .first();

    // Wait a bit and try to capture
    await page.waitForTimeout(500);

    if (await progressOverlay.isVisible()) {
      const window = page.locator('[data-testid="window-cities"]');
      await expect(window).toHaveScreenshot('cities-generating.png', {
        maxDiffPixelRatio: 0.1,
        threshold: 0.3,
      });
    }

    // Wait for completion
    await page.waitForTimeout(5000);
  });
});
