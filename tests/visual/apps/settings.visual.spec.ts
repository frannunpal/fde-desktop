import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';

// Helper: fresh isolated context with video recording per test
async function setupPage(browser: import('@playwright/test').Browser, outputDir: string) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: outputDir },
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.waitForSelector('[role="toolbar"]', { timeout: 15000 });
  await closeDefaultWelcomeWindow(page);
  return { context, page };
}

test.describe('Settings Visual', () => {
  test('settings window clean state', async ({ browser }, testInfo) => {
    const { context, page } = await setupPage(browser, testInfo.outputDir);

    try {
      await openAppFromLauncher(page, 'settings');

      const settingsWindow = page.locator('[data-testid="window-settings"]');
      await expect(settingsWindow).toBeVisible({ timeout: 5000 });

      const menuBar = settingsWindow.locator('[role="menubar"]').first();
      await expect(menuBar).toBeVisible({ timeout: 5000 });

      await expect(menuBar).toHaveScreenshot('settings-menubar-clean.png');
    } finally {
      const video = page.video();
      await context.close();
      if (testInfo.status === 'passed') await video?.delete();
    }
  });

  test.skip('wallpaper preview updates after applying placeholder URL', async ({
    browser,
  }, testInfo) => {
    const { context, page } = await setupPage(browser, testInfo.outputDir);

    try {
      await openAppFromLauncher(page, 'settings');

      const settingsWindow = page.locator('[data-testid="window-settings"]');
      await expect(settingsWindow).toBeVisible({ timeout: 10000 });

      // Navigate to Wallpaper section via the overview card
      await settingsWindow.getByRole('button', { name: 'Open Wallpaper settings' }).click();
      await page.waitForTimeout(300);

      // Use a stable external placeholder URL
      const imageUrl = 'https://placehold.net/600x400.png';
      const urlInput = settingsWindow.getByPlaceholder('https://example.com/image.jpg');
      await urlInput.fill(imageUrl);
      await settingsWindow.getByRole('button', { name: /apply/i }).click();

      // Wait for the preview img to reflect the new src
      const preview = settingsWindow.locator('img[alt]').first();
      await expect(preview).toHaveAttribute('src', imageUrl, { timeout: 5000 });
      await page.waitForTimeout(500);

      await expect(settingsWindow).toHaveScreenshot('settings-wallpaper-url-applied.png', {
        maxDiffPixels: 100000,
      });
    } finally {
      const video = page.video();
      await context.close();
      if (testInfo.status === 'passed') await video?.delete();
    }
  });

  test('settings window with dirty indicator', async ({ browser }, testInfo) => {
    const { context, page } = await setupPage(browser, testInfo.outputDir);

    try {
      await openAppFromLauncher(page, 'settings');

      const settingsWindow = page.locator('[data-testid="window-settings"]');
      await expect(settingsWindow).toBeVisible({ timeout: 5000 });

      const wallpaperCard = settingsWindow.locator('text=Wallpaper').first();
      await wallpaperCard.click();
      await page.waitForTimeout(300);

      const wallpaperOption = page
        .locator('[role="button"][aria-label]')
        .filter({ hasText: /.+\.(jpg|png|webp)/i })
        .first();

      if ((await wallpaperOption.count()) > 0) {
        await wallpaperOption.click();
        await page.waitForTimeout(300);

        const menuBar = settingsWindow.locator('[role="menubar"]').first();
        await expect(menuBar).toHaveScreenshot('settings-menubar-dirty.png');
      }
    } finally {
      const video = page.video();
      await context.close();
      if (testInfo.status === 'passed') await video?.delete();
    }
  });
});
