import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Viewport Resize E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      for (const db of databases) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
        }
      }
    });

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  async function openNotepad(page: import('@playwright/test').Page) {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
    return notepadWindow;
  }

  test('windows reposition when viewport shrinks on desktop', async ({ page }) => {
    const notepadWindow = await openNotepad(page);
    await page.waitForTimeout(500);

    const initialBox = await notepadWindow.boundingBox();
    expect(initialBox).toBeTruthy();

    await page.setViewportSize({ width: 960, height: 540 });
    await page.waitForTimeout(500);

    const newBox = await notepadWindow.boundingBox();
    expect(newBox).toBeTruthy();
    expect(newBox!.x).toBeGreaterThanOrEqual(0);
    expect(newBox!.y).toBeGreaterThanOrEqual(0);
    expect(newBox!.x).toBeLessThan(960);
    expect(newBox!.y).toBeLessThan(540);
  });

  test('windows snap to fullscreen when viewport resizes to mobile', async ({ page }) => {
    const notepadWindow = await openNotepad(page);
    await page.waitForTimeout(500);

    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    const box = await notepadWindow.boundingBox();
    expect(box).toBeTruthy();
    expect(Math.abs(box!.x)).toBeLessThan(2);
    expect(Math.abs(box!.y)).toBeLessThan(2);
    expect(box!.width).toBeCloseTo(375, -1);
    expect(box!.height).toBeCloseTo(667 - 48, -1);
  });

  test('windows stay within bounds after viewport grows', async ({ page }) => {
    const notepadWindow = await openNotepad(page);
    await page.waitForTimeout(500);

    await page.setViewportSize({ width: 1600, height: 900 });
    await page.waitForTimeout(500);

    await expect(notepadWindow).toBeVisible();
    const box = await notepadWindow.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
  });

  test('minimized windows are not affected by viewport resize', async ({ page }) => {
    await openNotepad(page);
    await page.waitForTimeout(500);

    const minimizeButton = page.locator(
      '[data-testid="window-notepad"] button[aria-label="Minimize"]',
    );
    await minimizeButton.click();
    await page.waitForTimeout(1000);

    await page.setViewportSize({ width: 960, height: 540 });
    await page.waitForTimeout(500);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).not.toBeVisible();
  });

  test('mobile window buttons work with click on small viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const minimizeButton = notepadWindow.locator('button[aria-label="Minimize"]');
    await minimizeButton.click();
    await page.waitForTimeout(1000);

    await expect(notepadWindow).not.toBeVisible({ timeout: 5000 });
  });
});
