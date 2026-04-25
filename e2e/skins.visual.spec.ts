import { test, expect } from '@playwright/test';
import {
  gotoDesktop,
  openSettingsAppearance,
  selectSkin,
  openFileManager,
} from './helpers/skin-helpers';

test.describe('Skins Visual Regression', () => {
  test.beforeEach(async ({ page }) => {
    await gotoDesktop(page);
  });

  test('default skin visual snapshot', async ({ page }) => {
    await openFileManager(page);

    await expect(page).toHaveScreenshot('default-skin-window.png', {
      maxDiffPixels: 100,
    });
  });

  test('dracula skin visual snapshot', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'dracula');
    await page.waitForTimeout(500);

    await openFileManager(page);

    await expect(page).toHaveScreenshot('dracula-skin-window.png', {
      maxDiffPixels: 100,
    });
  });

  test('nord skin visual snapshot', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'nord');
    await page.waitForTimeout(500);

    await openFileManager(page);

    await expect(page).toHaveScreenshot('nord-skin-window.png', {
      maxDiffPixels: 100,
    });
  });

  test('skin selector UI snapshot', async ({ page }) => {
    await openSettingsAppearance(page);

    const skinCards = page.locator('[data-testid="skin-cards-grid"]');
    await expect(skinCards).toHaveScreenshot('skin-selector.png', {
      maxDiffPixels: 50,
    });
  });
});
