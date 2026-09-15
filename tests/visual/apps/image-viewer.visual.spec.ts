import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Image Viewer Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('image viewer with image loaded', async ({ page }) => {
    const imageIcon = page
      .locator(
        '[role="button"][aria-label*=".jpg"], [role="button"][aria-label*=".png"], [role="button"][aria-label*=".jpeg"]',
      )
      .first();

    await page.waitForTimeout(500);
    await imageIcon.dblclick({ force: true });

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(1000);

    await expect(imageWindow).toHaveScreenshot('image-viewer-loaded.png', {
      maxDiffPixelRatio: 0.1,
      threshold: 0.3,
    });
  });

  test.setTimeout(60000);
  test('uploaded image shows in image viewer', async ({ page }) => {
    // Open Uploader from the Launcher
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const uploaderItem = page.getByRole('menuitem', { name: /uploader/i });
    await uploaderItem.click();

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    // Upload the wallpaper image
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles('public/Images/wallpaper.jpg');

    // Upload to root (no folder selection needed)
    const uploadBtn = uploaderWindow.locator('[data-testid="uploader-upload"]');
    await expect(uploadBtn).toBeVisible({ timeout: 5000 });
    await uploadBtn.click();

    // Wait for the success screen, then open the file
    const openFileBtn = uploaderWindow.locator('[data-testid="uploader-open-file"]');
    await expect(openFileBtn).toBeVisible({ timeout: 10000 });
    await openFileBtn.click();

    // Image viewer should open
    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    // Wait for image to fully load
    await expect(imageWindow.locator('img[src^="blob:"]')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(1000);

    await expect(imageWindow).toHaveScreenshot('image-viewer-uploaded.png');
  });

  test('image viewer controls', async ({ page }) => {
    const imageIcon = page
      .locator(
        '[role="button"][aria-label*=".jpg"], [role="button"][aria-label*=".png"], [role="button"][aria-label*=".jpeg"]',
      )
      .first();

    await page.waitForTimeout(500);
    await imageIcon.dblclick({ force: true });

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    const toolbar = imageWindow.locator('nav, [role="toolbar"]').first();
    if ((await toolbar.count()) > 0) {
      await expect(toolbar).toHaveScreenshot('image-viewer-controls.png');
    }
  });

  test('image viewer menu bar with zoom and fit controls', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick({ force: true });

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    const menuBar = imageWindow.getByRole('menubar');
    await expect(menuBar).toBeVisible({ timeout: 3000 });

    await expect(menuBar).toHaveScreenshot('image-viewer-menu-bar.png', {
      maxDiffPixelRatio: 0.05,
    });
  });

  test('image viewer with fit to window disabled', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();
    await imageIcon.dblclick({ force: true });

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    const fitSwitch = imageWindow.getByRole('switch', { name: /fit to window/i });
    await expect(fitSwitch).toBeChecked();
    await fitSwitch.click();
    await page.waitForTimeout(300);

    await expect(imageWindow).toHaveScreenshot('image-viewer-fit-disabled.png');
  });
});
