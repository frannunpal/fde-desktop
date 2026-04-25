import { test, expect } from '@playwright/test';
import {
  gotoDesktop,
  openSettingsAppearance,
  selectSkin,
  openFileManager,
} from './helpers/skin-helpers';

test.describe('Visual Regression - All Skins', () => {
  test.beforeEach(async ({ page }) => {
    await gotoDesktop(page);
  });

  // Dark mode skins
  const darkSkins = ['dracula', 'nord', 'monokai', 'solarized-dark', 'breeze-dark'];

  for (const skinId of darkSkins) {
    test(`should render ${skinId} skin correctly`, async ({ page }) => {
      await openSettingsAppearance(page);
      await selectSkin(page, skinId);
      await page.waitForTimeout(500); // Wait for CSS to apply

      await openFileManager(page);
      await page.waitForTimeout(300);

      await expect(page).toHaveScreenshot(`${skinId}-skin-desktop.png`, {
        maxDiffPixels: 100,
      });
    });
  }

  // Light mode skins - need to switch theme mode
  const lightSkins = [
    { id: 'monokai-light', name: 'Monokai Light' },
    { id: 'solarized-light', name: 'Solarized Light' },
    { id: 'breeze-light', name: 'Breeze Light' },
  ];

  for (const { id, name } of lightSkins) {
    test(`should render ${name} skin correctly`, async ({ page }) => {
      await openSettingsAppearance(page);
      await selectSkin(page, id);
      await page.waitForTimeout(500);

      await openFileManager(page);
      await page.waitForTimeout(300);

      await expect(page).toHaveScreenshot(`${id}-skin-desktop.png`, {
        maxDiffPixels: 100,
      });
    });
  }
});

test.describe('Visual Regression - Skin Previews', () => {
  test('should render skin card grid correctly', async ({ page }) => {
    await gotoDesktop(page);
    await openSettingsAppearance(page);

    const skinGrid = page.locator('[data-testid="skin-cards-grid"]');
    await expect(skinGrid).toHaveScreenshot('skin-grid-full.png', {
      maxDiffPixels: 150,
    });
  });

  for (const skinId of ['default', 'dracula', 'nord', 'monokai', 'solarized-dark']) {
    test(`should render ${skinId} skin card correctly`, async ({ page }) => {
      await gotoDesktop(page);
      await openSettingsAppearance(page);

      const skinCard = page.locator(`[data-testid="skin-card-${skinId}"]`);
      await expect(skinCard).toHaveScreenshot(`skin-card-${skinId}.png`, {
        maxDiffPixels: 50,
      });
    });
  }

  test('should show active state on selected skin card', async ({ page }) => {
    await gotoDesktop(page);
    await openSettingsAppearance(page);
    await selectSkin(page, 'nord');
    await page.waitForTimeout(200);

    const nordCard = page.locator('[data-testid="skin-card-nord"]');
    await expect(nordCard).toHaveScreenshot('skin-card-active-state.png', {
      maxDiffPixels: 20,
    });
  });
});

test.describe('Visual Regression - Window Controls', () => {
  test.beforeEach(async ({ page }) => {
    await gotoDesktop(page);
  });

  test('should render default window controls', async ({ page }) => {
    await openFileManager(page);

    const windowHeader = page.locator('[data-testid="file-manager-window"] .window-header');
    await expect(windowHeader).toHaveScreenshot('window-controls-default.png', {
      maxDiffPixels: 30,
    });
  });

  test('should render macOS style window controls', async ({ page }) => {
    await openSettingsAppearance(page);

    // Select Dracula (has macos style) or use the segmented control
    await selectSkin(page, 'dracula');
    await page.locator('text=macOS').click();
    await page.waitForTimeout(300);

    await openFileManager(page);
    await page.waitForTimeout(200);

    const windowHeader = page.locator('[data-testid="file-manager-window"] .window-header');
    await expect(windowHeader).toHaveScreenshot('window-controls-macos.png', {
      maxDiffPixels: 30,
    });
  });
});

test.describe('Visual Regression - Theme Transitions', () => {
  test('should capture desktop transition between skins', async ({ page }) => {
    await gotoDesktop(page);
    await openSettingsAppearance(page);

    // Start with default
    await selectSkin(page, 'default');
    await page.waitForTimeout(300);

    await expect(page).toHaveScreenshot('desktop-default-skin.png', {
      maxDiffPixels: 100,
    });

    // Switch to Dracula
    await selectSkin(page, 'dracula');
    await page.waitForTimeout(300);

    await expect(page).toHaveScreenshot('desktop-dracula-skin.png', {
      maxDiffPixels: 100,
    });

    // Switch to Nord
    await selectSkin(page, 'nord');
    await page.waitForTimeout(300);

    await expect(page).toHaveScreenshot('desktop-nord-skin.png', {
      maxDiffPixels: 100,
    });
  });
});
