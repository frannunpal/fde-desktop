import { test, expect } from '@playwright/test';
import { reloadAndWait } from '../helpers/docker-helpers';

async function openSettingsApp(page: import('@playwright/test').Page): Promise<void> {
  const settingsIcon = page.locator('[role="button"][aria-label="Settings"]');
  await expect(settingsIcon).toBeVisible({ timeout: 10000 });
  await settingsIcon.dblclick();
  await page.waitForSelector('[data-testid="window-settings"]', { timeout: 10000 });
  await page.waitForTimeout(500);
}

async function navigateToWallpaperSection(page: import('@playwright/test').Page): Promise<void> {
  const settingsWindow = page.locator('[data-testid="window-settings"]');
  const wallpaperNavBtn = settingsWindow.locator('button[aria-label="Wallpaper"]');
  await expect(wallpaperNavBtn).toBeVisible({ timeout: 5000 });
  await wallpaperNavBtn.click();
  await page.waitForTimeout(300);
}

test.describe('Docker: Wallpaper Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await reloadAndWait(page);
  });

  test('desktop shows a gradient wallpaper by default', async ({ page }) => {
    // Arrange & Act: desktop is already visible after load
    const desktop = page.locator('[data-testid="desktop-area"]');

    // Assert
    const backgroundImage = await desktop.evaluate(el => (el as HTMLElement).style.backgroundImage);
    expect(backgroundImage).toContain('linear-gradient');
  });

  test('switching to static image module shows image preview', async ({ page }) => {
    // Arrange
    await openSettingsApp(page);
    await navigateToWallpaperSection(page);
    const settingsWindow = page.locator('[data-testid="window-settings"]');

    // Act: click the "Static Image" tab in the segmented control
    const staticImageTab = settingsWindow.getByText('Static Image').first();
    await expect(staticImageTab).toBeVisible({ timeout: 5000 });
    await staticImageTab.click();
    await page.waitForTimeout(300);

    // Assert: preview image is visible (should show DEFAULT_WALLPAPER_URL when no custom wallpaper)
    const previewImg = settingsWindow.locator('img[alt]').first();
    await expect(previewImg).toBeVisible({ timeout: 3000 });
  });

  test('switching to gradient module shows gradient type controls', async ({ page }) => {
    // Arrange
    await openSettingsApp(page);
    await navigateToWallpaperSection(page);
    const settingsWindow = page.locator('[data-testid="window-settings"]');

    // Act: click the "Gradient" tab in the segmented control
    const gradientTab = settingsWindow.getByText('Gradient').first();
    await expect(gradientTab).toBeVisible({ timeout: 5000 });
    await gradientTab.click();
    await page.waitForTimeout(300);

    // Assert: gradient type controls (Linear / Radial / Conic) are visible
    await expect(settingsWindow.getByText('Linear').first()).toBeVisible({ timeout: 3000 });
    await expect(settingsWindow.getByText('Radial').first()).toBeVisible({ timeout: 3000 });
    await expect(settingsWindow.getByText('Conic').first()).toBeVisible({ timeout: 3000 });
  });

  test('applying a URL wallpaper updates the desktop background', async ({ page }) => {
    // Arrange
    await openSettingsApp(page);
    await navigateToWallpaperSection(page);
    const settingsWindow = page.locator('[data-testid="window-settings"]');

    // Switch to static module first
    const staticImageTab = settingsWindow.getByText('Static Image').first();
    await expect(staticImageTab).toBeVisible({ timeout: 5000 });
    await staticImageTab.click();
    await page.waitForTimeout(300);

    // Act: fill in a URL and click Apply
    const urlInput = settingsWindow.locator('input[placeholder*="https://"]').first();
    await expect(urlInput).toBeVisible({ timeout: 5000 });
    await urlInput.fill('https://example.com/test-wallpaper.jpg');

    const applyButton = settingsWindow.getByRole('button', { name: /apply/i }).last();
    await expect(applyButton).toBeEnabled({ timeout: 3000 });
    await applyButton.click();
    await page.waitForTimeout(500);

    // Assert: desktop backgroundImage now contains url()
    const desktop = page.locator('[data-testid="desktop-area"]');
    const backgroundImage = await desktop.evaluate(el => (el as HTMLElement).style.backgroundImage);
    expect(backgroundImage).toContain('url(');
    expect(backgroundImage).toContain('example.com/test-wallpaper.jpg');
  });

  test('reset button restores gradient wallpaper', async ({ page }) => {
    // Arrange: first set a URL wallpaper
    await openSettingsApp(page);
    await navigateToWallpaperSection(page);
    const settingsWindow = page.locator('[data-testid="window-settings"]');

    const staticImageTab = settingsWindow.getByText('Static Image').first();
    await expect(staticImageTab).toBeVisible({ timeout: 5000 });
    await staticImageTab.click();
    await page.waitForTimeout(300);

    const urlInput = settingsWindow.locator('input[placeholder*="https://"]').first();
    await urlInput.fill('https://example.com/test-wallpaper.jpg');
    const applyButton = settingsWindow.getByRole('button', { name: /apply/i }).last();
    await applyButton.click();
    await page.waitForTimeout(300);

    // Act: click Reset to Default button (within Wallpaper section)
    const resetButton = settingsWindow.locator('main').getByRole('button', { name: /reset/i });
    await expect(resetButton).toBeVisible({ timeout: 5000 });
    await resetButton.click();
    await page.waitForTimeout(500);

    // Assert: desktop background is a gradient again
    const desktop = page.locator('[data-testid="desktop-area"]');
    const backgroundImage = await desktop.evaluate(el => (el as HTMLElement).style.backgroundImage);
    expect(backgroundImage).toContain('linear-gradient');
  });
});
