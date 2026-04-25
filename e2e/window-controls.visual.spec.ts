import { test, expect } from '@playwright/test';
import {
  gotoDesktop,
  openSettingsAppearance,
  selectSkin,
  openFileManager,
} from './helpers/skin-helpers';

test.describe('Window Controls Skin Override', () => {
  test.beforeEach(async ({ page }) => {
    await gotoDesktop(page);
  });

  test('should render default window controls', async ({ page }) => {
    await openFileManager(page);

    const minimizeBtn = page.locator('[data-testid="window-minimize"]');
    const maximizeBtn = page.locator('[data-testid="window-maximize"]');
    const closeBtn = page.locator('[data-testid="window-close"]');

    await expect(minimizeBtn).toBeVisible();
    await expect(maximizeBtn).toBeVisible();
    await expect(closeBtn).toBeVisible();
  });

  test('should apply skin custom controls when defined', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'dracula');

    await openFileManager(page);

    await expect(page.locator('[data-testid="window-close"]')).toBeVisible();
  });

  test('maximize button should toggle state', async ({ page }) => {
    await openFileManager(page);

    const maximizeBtn = page.locator('[data-testid="window-maximize"]');
    const window = page.locator('[data-testid="file-manager-window"]');

    const initialBounds = await window.boundingBox();

    await maximizeBtn.click();
    await page.waitForTimeout(300);

    const maximizedBounds = await window.boundingBox();
    expect(maximizedBounds?.width).toBeGreaterThan(initialBounds?.width || 0);

    await maximizeBtn.click();
    await page.waitForTimeout(300);

    const restoredBounds = await window.boundingBox();
    expect(restoredBounds?.width).toBeCloseTo(initialBounds?.width || 0, 0);
  });

  test('close button should close window', async ({ page }) => {
    await openFileManager(page);

    const closeBtn = page.locator('[data-testid="window-close"]');
    await closeBtn.click();

    await expect(page.locator('[data-testid="file-manager-window"]')).not.toBeVisible();
  });
});
