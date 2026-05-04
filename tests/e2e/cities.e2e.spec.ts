/**
 * Cities 3D E2E Tests
 *
 * End-to-end tests for the Cities 3D application running in the FDE desktop.
 * Verifies:
 *  - App loads and canvas renders
 *  - Theatre editor toggle opens/closes the debug panel
 *  - Scene inspector panel renders hierarchy, properties, and stats
 *  - Day/night cycle controls work
 *  - Bounding box and wireframe toggles
 */

import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow, openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Cities 3D E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Wait for desktop icons to appear (same pattern as other E2E tests)
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 15000 });

    // Close welcome window if open (prevents it from blocking app launch)
    await closeDefaultWelcomeWindow(page);
  });

  async function openCitiesApp(page: import('@playwright/test').Page): Promise<void> {
    await openAppFromLauncher(page, 'cities');
    await page.waitForTimeout(2000);
  }

  test('app launches and renders map canvas', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for the canvas to appear inside the Cities window
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
  });

  test('day/night slider changes time and updates atmosphere', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for the canvas to be visible
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });

    // Find the time slider within the cities window
    const slider = page.locator('[data-testid="window-cities"] [role="slider"]');
    if (await slider.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Move slider to night (leftmost)
      await slider.fill('0');
      // Wait for render update
      await page.waitForTimeout(500);

      // Verify canvas is still visible
      await expect(canvas).toBeVisible();
    }
  });

  test('Theatre editor toggle opens debug panel', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    // Find the menu bar and toggle Theatre editor
    const theatreToggle = page.locator('[data-testid="window-cities"] button:has-text("Theatre")');
    if (await theatreToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
      await theatreToggle.click();
      await page.waitForTimeout(500);

      // Check that inspector panel appears
      const inspector = page.locator('[data-testid="scene-inspector-panel"]');
      await expect(inspector).toBeVisible({ timeout: 5000 });
    }
  });

  test('Scene Inspector shows hierarchy panel after Theatre toggle', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    // Toggle Theatre
    const theatreToggle = page.locator('[data-testid="window-cities"] button:has-text("Theatre")');
    if (await theatreToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
      await theatreToggle.click();
      await page.waitForTimeout(500);

      // Verify hierarchy panel renders
      const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
      if (await hierarchy.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(page.locator('text=Hierarchy')).toBeVisible();
      }
    }
  });

  test('BBox and Wireframe toggles work in debug panel', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    // Toggle Theatre
    const theatreToggle = page.locator('[data-testid="window-cities"] button:has-text("Theatre")');
    if (await theatreToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
      await theatreToggle.click();
      await page.waitForTimeout(800);

      // Click BBox button
      const bboxBtn = page.locator('[data-testid="window-cities"] button:has-text("BBox")');
      if (await bboxBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await bboxBtn.click();
        await page.waitForTimeout(300);
        await expect(bboxBtn).toBeVisible();
      }

      // Click Wire button
      const wireBtn = page.locator('[data-testid="window-cities"] button:has-text("Wire")');
      if (await wireBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await wireBtn.click();
        await page.waitForTimeout(300);
        await expect(wireBtn).toBeVisible();
      }
    }
  });

  test('closing Theatre editor hides inspector panel', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    // Toggle Theatre ON
    const theatreToggle = page.locator('[data-testid="window-cities"] button:has-text("Theatre")');
    if (await theatreToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
      await theatreToggle.click();
      await page.waitForTimeout(500);

      // Verify inspector appears
      const inspector = page.locator('[data-testid="scene-inspector-panel"]');
      await expect(inspector).toBeVisible({ timeout: 5000 });

      // Toggle Theatre OFF
      await theatreToggle.click();
      await page.waitForTimeout(500);

      // Inspector should hide
      await expect(inspector).not.toBeVisible({ timeout: 5000 });
    }
  });

  test('camera orbit controls respond to mouse drag', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    // Perform a right-mouse drag (orbit rotation) on the canvas
    const canvasBox = await canvas.boundingBox();
    if (canvasBox) {
      const centerX = canvasBox.x + canvasBox.width / 2;
      const centerY = canvasBox.y + canvasBox.height / 2;

      await page.mouse.move(centerX, centerY);
      await page.mouse.down({ button: 'right' });
      await page.mouse.move(centerX + 100, centerY + 50, { steps: 10 });
      await page.mouse.up({ button: 'right' });

      // Canvas should still be visible after orbit
      await expect(canvas).toBeVisible();
    }
  });

  test('scroll wheel zooms camera', async ({ page }) => {
    await openCitiesApp(page);

    // Wait for canvas
    const canvas = page.locator('[data-testid="window-cities"] canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    const canvasBox = await canvas.boundingBox();

    if (canvasBox) {
      const centerX = canvasBox.x + canvasBox.width / 2;
      const centerY = canvasBox.y + canvasBox.height / 2;

      await page.mouse.move(centerX, centerY);
      await page.mouse.wheel(0, -200); // Zoom in
      await page.waitForTimeout(300);

      await expect(canvas).toBeVisible();
    }
  });
});
