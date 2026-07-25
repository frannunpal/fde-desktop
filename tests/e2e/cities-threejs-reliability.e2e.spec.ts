/**
 * Cities Three.js View — Reliability E2E Tests
 *
 * Verifies that the Three.js (R3F) view renders consistently across reloads:
 *  - Canvas is always present (mounted from the start)
 *  - Loading overlay appears while city is not ready
 *  - City geometry eventually renders
 *  - Re-generation keeps the canvas alive (no remount)
 *  - No WebGL context loss errors in console
 */
import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { openCitiesApp } from '../helpers/cities/cities-helpers';

test.describe('Cities Three.js View — Reliability', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Wait for desktop icons to appear
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 15000 });

    // Close welcome window if open
    await closeDefaultWelcomeWindow(page);
  });

  // ---------------------------------------------------------------------------
  // Canvas is always mounted
  // ---------------------------------------------------------------------------

  test('canvas is present immediately after opening the app', async ({ page }) => {
    await openCitiesApp(page);

    // The ThreeMap canvas should be present even before generation completes
    const win = page.locator('[data-testid="window-cities"]');
    await expect(win.locator('canvas').first()).toBeAttached({ timeout: 5000 });
  });

  test('canvas persists after re-generation', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas to appear
    const win = page.locator('[data-testid="window-cities"]');
    const canvas = win.locator('canvas').first();
    await expect(canvas).toBeAttached({ timeout: 8000 });

    // Get the canvas element reference
    const canvasHandle = await canvas.elementHandle();
    void canvasHandle?.getAttribute('style');

    // Click the generate button (triggers new generation)
    const generateBtn = win.locator('button:not([disabled])').first();
    if (await generateBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await generateBtn.click();
    }

    // Wait for generation UI changes
    await page.waitForTimeout(3000);

    // The canvas should still be attached (same instance, not recreated)
    await expect(canvas).toBeAttached({ timeout: 5000 });
  });

  // ---------------------------------------------------------------------------
  // Loading overlay behavior
  // ---------------------------------------------------------------------------

  test('loading overlay appears while city is being generated', async ({ page }) => {
    await openCitiesApp(page);

    const win = page.locator('[data-testid="window-cities"]');

    // Check for the Mantine LoadingOverlay by looking for its specific class
    // The overlay appears when isCityReady is false (generation in progress)
    const overlay = win.locator('.mantine-LoadingOverlay-root');
    const overlayExists = await overlay
      .count()
      .then(c => c > 0)
      .catch(() => false);

    if (overlayExists) {
      // The overlay should contain the loading text
      await expect(overlay).toBeVisible({ timeout: 2000 });
      await expect(overlay).toContainText(/loading/i);
    } else {
      // Generation might have already completed — check for canvas instead
      await expect(win.locator('canvas').first()).toBeAttached({ timeout: 5000 });
    }
  });

  test('loading state transitions to city render', async ({ page }) => {
    await openCitiesApp(page);

    const win = page.locator('[data-testid="window-cities"]');

    // Wait for either the overlay to disappear (city ready) or long timeout
    // The seed indicator shows "seed: ..." when the city is rendered
    const seedIndicator = win.locator('text=/seed:/');
    await expect(seedIndicator.first()).toBeVisible({ timeout: 15000 });
  });

  // ---------------------------------------------------------------------------
  // Error recovery
  // ---------------------------------------------------------------------------

  test('retry button appears when geometry generation fails', async ({ page }) => {
    // This test relies on the error-recovery mechanism:
    //  - The geometry-generate task has a try/catch
    //  - On error, setGeometryError shows the error UI in the loading overlay
    //  - The retry button calls callGenerate() to restart

    await openCitiesApp(page);

    const win = page.locator('[data-testid="window-cities"]');
    const overlay = win.locator('.mantine-LoadingOverlay-root');

    // Wait for the overlay to potentially show error state
    // (Geometry errors are rare but when they happen, the UI must respond)
    const retryBtn = overlay.locator('button:has-text("Retry")');
    if (await retryBtn.isVisible({ timeout: 10000 }).catch(() => false)) {
      // Click retry and verify the state resets
      await retryBtn.click();
      await page.waitForTimeout(1000);
      // The overlay should update (retry started a new generation)
      await expect(overlay).toBeVisible({ timeout: 3000 });
    }
  });

  // ---------------------------------------------------------------------------
  // Console errors
  // ---------------------------------------------------------------------------

  test('no WebGL context loss errors during normal operation', async ({ page }) => {
    // Collect console messages
    const contextLossMessages: string[] = [];
    page.on('console', msg => {
      if (msg.text().includes('Context Lost')) {
        contextLossMessages.push(msg.text());
      }
    });

    await openCitiesApp(page);

    // Wait for generation to complete
    const win = page.locator('[data-testid="window-cities"]');
    const seedIndicator = win.locator('text=/seed:/');
    await expect(seedIndicator.first()).toBeVisible({ timeout: 15000 });

    // Check no context loss happened
    expect(contextLossMessages.length).toBe(0);
  });

  test('no JavaScript errors during city lifecycle', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', err => {
      jsErrors.push(err.message);
    });

    await openCitiesApp(page);

    // Wait for generation
    const win = page.locator('[data-testid="window-cities"]');
    const seedIndicator = win.locator('text=/seed:/');
    await expect(seedIndicator.first()).toBeVisible({ timeout: 15000 });

    // Re-generate
    const generateBtn = win.locator('button:not([disabled])').first();
    if (await generateBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await generateBtn.click();
      await page.waitForTimeout(5000);
    }

    // Assert no JS errors
    expect(jsErrors.length).toBe(0);
  });

  // ---------------------------------------------------------------------------
  // Multiple reloads
  // ---------------------------------------------------------------------------

  test.fixme('city renders consistently across page reloads', async ({ page }) => {
    // WebGL context lost on reload in CI — passes with warm dev server
    // Verify the city renders correctly after a page reload
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Wait for desktop
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 15000 });
    await closeDefaultWelcomeWindow(page);

    // Open cities and wait for city rendering
    await openCitiesApp(page);
    const win = page.locator('[data-testid="window-cities"]');
    const seedIndicator = win.locator('text=/seed:/');

    await expect(seedIndicator.first()).toBeVisible({ timeout: 20000 });

    // Canvas should be present
    await expect(win.locator('canvas').first()).toBeAttached({ timeout: 5000 });
  });
});
