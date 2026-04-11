import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../../../src/Shared/Testing/Utils/launcherHelpers';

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

test.describe('Wallpaper Docker Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('desktop shows a gradient wallpaper by default', async ({ page }) => {
    const desktopArea = page.locator('[data-testid="desktop-area"]');
    const backgroundDiv = desktopArea.locator('div').first();
    const backgroundImage = await backgroundDiv.evaluate(
      el => (el as HTMLElement).style.backgroundImage,
    );
    expect(backgroundImage).toContain('radial-gradient');
  });

  test('switching to static image module shows image preview', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');
    await navigateToWallpaperSection(page);

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const staticImageTab = settingsWindow.getByText('Static Image').first();
    await expect(staticImageTab).toBeVisible({ timeout: 5000 });
    await staticImageTab.click();
    await page.waitForTimeout(300);

    const previewImg = settingsWindow.locator('img[alt]').first();
    await expect(previewImg).toBeVisible({ timeout: 3000 });
  });

  test('switching to gradient module shows gradient type controls', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');
    await navigateToWallpaperSection(page);

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const gradientTab = settingsWindow.getByText('Gradient').first();
    await expect(gradientTab).toBeVisible({ timeout: 5000 });
    await gradientTab.click();
    await page.waitForTimeout(300);

    await expect(settingsWindow.getByText('Linear').first()).toBeVisible({ timeout: 3000 });
    await expect(settingsWindow.getByText('Radial').first()).toBeVisible({ timeout: 3000 });
    await expect(settingsWindow.getByText('Conic').first()).toBeVisible({ timeout: 3000 });
  });

  test('applying a URL wallpaper updates the desktop background', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');
    await navigateToWallpaperSection(page);

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const staticImageTab = settingsWindow.getByText('Static Image').first();
    await expect(staticImageTab).toBeVisible({ timeout: 5000 });
    await staticImageTab.click();
    await page.waitForTimeout(300);

    const urlInput = settingsWindow.locator('input[placeholder*="https://"]').first();
    await expect(urlInput).toBeVisible({ timeout: 5000 });
    await urlInput.fill('https://placehold.net/600x400.png');

    const applyButton = settingsWindow.getByRole('button', { name: /apply/i }).last();
    await expect(applyButton).toBeEnabled({ timeout: 3000 });
    await applyButton.click();
    await page.waitForTimeout(500);

    const desktopArea = page.locator('[data-testid="desktop-area"]');
    const backgroundDiv = desktopArea.locator('div').first();
    const backgroundImage = await backgroundDiv.evaluate(
      el => (el as HTMLElement).style.backgroundImage,
    );
    expect(backgroundImage).toContain('url(');
    expect(backgroundImage).toContain('placehold.net');
  });

  test('reset button restores gradient wallpaper', async ({ page }) => {
    await openAppFromLauncher(page, 'settings');
    await navigateToWallpaperSection(page);

    const settingsWindow = page.locator('[data-testid="window-settings"]');
    const staticImageTab = settingsWindow.getByText('Static Image').first();
    await expect(staticImageTab).toBeVisible({ timeout: 5000 });
    await staticImageTab.click();
    await page.waitForTimeout(300);

    const urlInput = settingsWindow.locator('input[placeholder*="https://"]').first();
    await urlInput.fill('https://placehold.net/600x400.png');
    const applyButton = settingsWindow.getByRole('button', { name: /apply/i }).last();
    await applyButton.click();
    await page.waitForTimeout(300);

    const resetButton = settingsWindow.locator('main').getByRole('button', { name: /reset/i });
    await expect(resetButton).toBeVisible({ timeout: 5000 });
    await resetButton.click();
    await page.waitForTimeout(500);

    const desktopArea = page.locator('[data-testid="desktop-area"]');
    const backgroundDiv = desktopArea.locator('div').first();
    const backgroundImage = await backgroundDiv.evaluate(
      el => (el as HTMLElement).style.backgroundImage,
    );
    expect(backgroundImage).toContain('radial-gradient');
  });
});
