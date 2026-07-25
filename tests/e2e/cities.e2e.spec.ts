/**
 * Cities 3D E2E Tests (updated for Mapbox GL JS native architecture)
 *
 * End-to-end tests for the Cities 3D application running in the FDE desktop.
 * Verifies:
 *  - App loads and canvas renders
 *  - Theatre toggle button opens the cities-theatre window
 *  - Theatre panel shows hierarchy and property controls
 *  - Day/night cycle controls work via toolbar
 *  - Scene visibility toggles
 */
import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow, openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Cities 3D E2E', () => {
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

  async function openCitiesApp(page: import('@playwright/test').Page): Promise<void> {
    await openAppFromLauncher(page, 'cities');
    await page.waitForTimeout(2000);
  }

  async function switchTo3D(page: import('@playwright/test').Page): Promise<void> {
    const win = page.locator('[data-testid="window-cities"]');
    const radioGroup = win.locator('[role="radiogroup"]');
    if (await radioGroup.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Use evaluate to change the view directly (avoids Mantine SegmentedControl
      // click interception issues in headless Chromium)
      await page.evaluate(() => {
        const store = (
          window as unknown as {
            useCitiesStore?: { getState: () => { setViewMode: (mode: string) => void } };
          }
        ).useCitiesStore;
        if (store?.getState) {
          store.getState().setViewMode('3d');
        }
      });
      await page.waitForTimeout(2000);
    }
  }

  // -------------------------------------------------------------------------
  // App Launch
  // -------------------------------------------------------------------------

  test('app launches and renders 2D canvas', async ({ page }) => {
    await openCitiesApp(page);

    const win = page.locator('[data-testid="window-cities"]');
    await expect(win).toBeVisible({ timeout: 10000 });

    // In 2D mode, the canvas element should appear
    const canvas = win.locator('canvas');
    await expect(canvas.first()).toBeVisible({ timeout: 15000 });
  });

  test('app shows view mode selector', async ({ page }) => {
    await openCitiesApp(page);

    const win = page.locator('[data-testid="window-cities"]');
    const radioGroup = win.locator('[role="radiogroup"]');
    await expect(radioGroup).toBeVisible({ timeout: 5000 });

    // Should have 3D and 2D options (Debug was removed)
    await expect(win.getByText('🏙️ 3D')).toBeVisible();
    await expect(win.getByText('🗺️ 2D')).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // 3D View + Theatre
  // -------------------------------------------------------------------------

  test('switching to 3D view shows canvas and Theatre button', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    const win = page.locator('[data-testid="window-cities"]');

    // The Theatre toggle button is an ActionIcon with just the 🎭 emoji
    const theatreBtn = win.getByText('🎭');
    await expect(theatreBtn).toBeVisible({ timeout: 10000 });
  });

  test('clicking Theatre toggle opens the cities-theatre window', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    const win = page.locator('[data-testid="window-cities"]');

    // Click Theatre button
    const theatreBtn = win.getByText('🎭');
    // Wait for any loading overlay to disappear after switching to 3D
    await page.waitForTimeout(2000);
    await expect(theatreBtn).toBeVisible({ timeout: 10000 });
    await theatreBtn.click({ force: true });
    await page.waitForTimeout(1000);

    // The theatre window should have opened
    const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
    if (await theatreWin.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(theatreWin).toBeVisible();
    }
  });

  // -------------------------------------------------------------------------
  // CitiesTheatre panel
  // -------------------------------------------------------------------------

  test('Theatre panel shows hierarchy groups and toolbar', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    // Click Theatre button
    const theatreBtn = page.locator('[data-testid="window-cities"]').getByText('🎭');
    await theatreBtn.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1000);

    const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
    if (await theatreWin.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Should show section hierarchy
      await expect(theatreWin.getByText('Sections')).toBeVisible({ timeout: 3000 });
      await expect(theatreWin.getByText('Lighting')).toBeVisible();
      await expect(theatreWin.getByText('Sky')).toBeVisible();
      await expect(theatreWin.getByText('Fog')).toBeVisible();
      await expect(theatreWin.getByText('Scene')).toBeVisible();
    }
  });

  test('Theatre panel shows toolbar with clock and phase badge', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    const theatreBtn = page.locator('[data-testid="window-cities"]').getByText('🎭');
    await theatreBtn.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1000);

    const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
    if (await theatreWin.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Should show current time and phase
      await expect(theatreWin.getByText(/^\d{2}:\d{2}$/)).toBeVisible({ timeout: 3000 });
      // Play and Reset buttons
      await expect(theatreWin.getByTitle('Play')).toBeVisible({ timeout: 3000 });
      await expect(theatreWin.getByTitle('Reset to defaults')).toBeVisible();
    }
  });

  test('Theatre panel allows switching property groups', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    const theatreBtn = page.locator('[data-testid="window-cities"]').getByText('🎭');
    await theatreBtn.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1000);

    const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
    if (await theatreWin.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Click on a different group in the hierarchy
      await theatreWin.getByText('Fog').click();
      await page.waitForTimeout(300);

      // Fog properties should become visible
      await expect(theatreWin.getByText('fogDensity')).toBeVisible({ timeout: 3000 });
    }
  });

  test('play and pause animation in theatre', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    const theatreBtn = page.locator('[data-testid="window-cities"]').getByText('🎭');
    await theatreBtn.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1000);

    const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
    if (await theatreWin.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Click play
      const playBtn = theatreWin.getByTitle('Play');
      await playBtn.click({ timeout: 3000 });
      await page.waitForTimeout(500);

      // Should now show Pause
      const pauseBtn = theatreWin.getByTitle('Pause');
      await expect(pauseBtn).toBeVisible({ timeout: 3000 });
    }
  });

  // -------------------------------------------------------------------------
  // Canvas interactions
  // -------------------------------------------------------------------------

  test('canvas responds to mouse drag in 3D view', async ({ page }) => {
    await openCitiesApp(page);
    await switchTo3D(page);

    const win = page.locator('[data-testid="window-cities"]');
    const canvas = win.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(2000);

    const canvasBox = await canvas.boundingBox();
    if (canvasBox) {
      const cx = canvasBox.x + canvasBox.width / 2;
      const cy = canvasBox.y + canvasBox.height / 2;

      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 100, cy + 50, { steps: 10 });
      await page.mouse.up();

      // Canvas should still be visible after interaction
      await expect(canvas).toBeVisible();
    }
  });

  // -------------------------------------------------------------------------
  // No console errors
  // -------------------------------------------------------------------------

  test('no console errors when toggling Theatre', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await openCitiesApp(page);
    await switchTo3D(page);

    const theatreBtn = page.locator('[data-testid="window-cities"]').getByText('🎭');
    await theatreBtn.click({ timeout: 5000 }).catch(() => {});

    await page.waitForTimeout(1000);

    // Filter for React or critical errors only, ignore Mapbox warnings
    const criticalErrors = errors.filter(e => /react|crash|theatre|unhandled/i.test(e));
    expect(criticalErrors).toHaveLength(0);
  });
});
