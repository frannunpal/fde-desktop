import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Image Viewer Zoom/Fit E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('should display fit to window switch in menu bar', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const fitSwitch = imageWindow.getByRole('switch', { name: /fit to window/i });
    await expect(fitSwitch).toBeVisible({ timeout: 3000 });
    await expect(fitSwitch).toBeChecked();
  });

  test('should display zoom slider in menu bar', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const slider = imageWindow.getByRole('slider');
    await expect(slider).toBeVisible({ timeout: 3000 });
  });

  test('should display zoom percentage in slider label', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const zoomLabel = imageWindow.locator('text=/Zoom.*%/');
    await expect(zoomLabel).toBeVisible({ timeout: 3000 });
    const text = await zoomLabel.textContent();
    expect(text).toMatch(/\d+%/);
  });

  test('should toggle fit to window switch', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const fitSwitch = imageWindow.getByRole('switch', { name: /fit to window/i });
    await expect(fitSwitch).toBeChecked();

    await fitSwitch.click();
    await expect(fitSwitch).not.toBeChecked();

    await fitSwitch.click();
    await expect(fitSwitch).toBeChecked();
  });

  test('should not apply transform when fit to window is enabled', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const img = imageWindow.locator('img').first();
    const style = await img.getAttribute('style');
    expect(style).toBeNull();
  });

  test('should apply transform when fit to window is disabled', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const fitSwitch = imageWindow.getByRole('switch', { name: /fit to window/i });
    await fitSwitch.click();
    await expect(fitSwitch).not.toBeChecked();

    const img = imageWindow.locator('img').first();
    const style = await img.getAttribute('style');
    expect(style).toContain('transform');
  });

  test('should open file picker from File menu', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const fileMenu = imageWindow.getByRole('button', { name: /File/i });
    await fileMenu.click();

    const openItem = page.getByRole('menuitem', { name: /Open/i }).first();
    await expect(openItem).toBeVisible({ timeout: 2000 });

    await openItem.click();

    const filePickerDialog = page.getByRole('dialog', { name: /Open file/i });
    await expect(filePickerDialog).toBeVisible({ timeout: 3000 });
  });

  test('should have fit to window enabled by default on open', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const fitSwitch = imageWindow.getByRole('switch', { name: /fit to window/i });
    await expect(fitSwitch).toBeChecked();
  });

  test('should have File menu with Open and Exit options', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const fileMenu = imageWindow.getByRole('button', { name: /File/i });
    await fileMenu.click();

    await expect(page.getByRole('menuitem', { name: /Open/i })).toBeVisible({ timeout: 2000 });
    await expect(page.getByRole('menuitem', { name: /Exit/i })).toBeVisible({ timeout: 2000 });
  });
});
