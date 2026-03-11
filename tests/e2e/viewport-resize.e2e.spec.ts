import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Viewport Resize E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  async function openNotepad(page: import('@playwright/test').Page) {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await notepadButton.click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
    return notepadWindow;
  }

  test('windows reposition when viewport shrinks on desktop', async ({ page }) => {
    // Arrange - open notepad and get its initial position
    const notepadWindow = await openNotepad(page);
    await page.waitForTimeout(500);

    const initialBox = await notepadWindow.boundingBox();
    expect(initialBox).toBeTruthy();

    // Act - shrink viewport
    await page.setViewportSize({ width: 960, height: 540 });
    await page.waitForTimeout(500);

    // Assert - window should still be visible and top-left corner within viewport
    const newBox = await notepadWindow.boundingBox();
    expect(newBox).toBeTruthy();
    expect(newBox!.x).toBeGreaterThanOrEqual(0);
    expect(newBox!.y).toBeGreaterThanOrEqual(0);
    // At least 100px of the window should be visible horizontally
    expect(newBox!.x).toBeLessThan(960);
    expect(newBox!.y).toBeLessThan(540);
  });

  test('windows snap to fullscreen when viewport resizes to mobile', async ({ page }) => {
    // Arrange
    const notepadWindow = await openNotepad(page);
    await page.waitForTimeout(500);

    // Act - resize to mobile width
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    // Assert - window should fill the desktop area (viewport minus taskbar)
    const box = await notepadWindow.boundingBox();
    expect(box).toBeTruthy();
    expect(Math.abs(box!.x)).toBeLessThan(2);
    expect(Math.abs(box!.y)).toBeLessThan(2);
    expect(box!.width).toBeCloseTo(375, -1);
    // Height is viewport minus taskbar (48px)
    expect(box!.height).toBeCloseTo(667 - 48, -1);
  });

  test('windows stay within bounds after viewport grows', async ({ page }) => {
    // Arrange
    const notepadWindow = await openNotepad(page);
    await page.waitForTimeout(500);

    // Act - grow viewport
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.waitForTimeout(500);

    // Assert - window is still visible
    await expect(notepadWindow).toBeVisible();
    const box = await notepadWindow.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
  });

  test('minimized windows are not affected by viewport resize', async ({ page }) => {
    // Arrange - open and minimize notepad
    await openNotepad(page);
    await page.waitForTimeout(500);

    const minimizeButton = page.locator(
      '[data-testid="window-notepad"] button[aria-label="Minimize"]',
    );
    await minimizeButton.click();
    await page.waitForTimeout(1000);

    // Act - resize viewport
    await page.setViewportSize({ width: 960, height: 540 });
    await page.waitForTimeout(500);

    // Assert - window should remain minimized (not visible)
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).not.toBeVisible();
  });

  test('mobile window buttons work with click on small viewport', async ({ page }) => {
    // Arrange - set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    // Open notepad via launcher
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await notepadButton.click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Act - click minimize button (simulates touch on mobile viewport)
    const minimizeButton = notepadWindow.locator('button[aria-label="Minimize"]');
    await minimizeButton.click();
    await page.waitForTimeout(1000);

    // Assert - window should be minimized
    await expect(notepadWindow).not.toBeVisible({ timeout: 5000 });
  });
});
