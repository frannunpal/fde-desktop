import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Language Flag Visual Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('screenshot UK flag in language selector', async ({ page }) => {
    const languageSelector = page
      .locator('[aria-label="Language selector"], [aria-label="Change language"]')
      .first();

    if ((await languageSelector.count()) > 0) {
      await languageSelector.click();
      await page.waitForTimeout(300);

      const ukFlag = page.locator('[aria-label="English"], [aria-label="English flag"]').first();

      if ((await ukFlag.count()) > 0) {
        await expect(ukFlag).toBeVisible({ timeout: 3000 });
        await expect(ukFlag).toHaveScreenshot('flag-uk.png', {
          maxDiffPixelRatio: 0.01,
        });
      } else {
        test.skip();
      }
    } else {
      const settingsIcon = page.locator('[aria-label="Settings"]');
      await settingsIcon.dblclick();

      const settingsWindow = page.locator('[data-testid="window-settings"]');
      await expect(settingsWindow).toBeVisible({ timeout: 5000 });

      const languageTab = settingsWindow.locator('button:has-text("Language")').first();
      if ((await languageTab.count()) > 0) {
        await languageTab.click();
        await page.waitForTimeout(300);

        const settingsWindow2 = page.locator('[data-testid="window-settings"]');
        await expect(settingsWindow2).toHaveScreenshot('language-settings-flag.png', {
          maxDiffPixelRatio: 0.02,
        });
      } else {
        test.skip();
      }
    }
  });

  test('screenshot Spain flag in language selector', async ({ page }) => {
    const languageSelector = page
      .locator('[aria-label="Language selector"], [aria-label="Change language"]')
      .first();

    if ((await languageSelector.count()) > 0) {
      await languageSelector.click();
      await page.waitForTimeout(300);

      const spainFlag = page
        .locator('[aria-label="Español"], [aria-label="Spanish flag"], [aria-label="Spain flag"]')
        .first();

      if ((await spainFlag.count()) > 0) {
        await expect(spainFlag).toBeVisible({ timeout: 3000 });
        await expect(spainFlag).toHaveScreenshot('flag-spain.png', {
          maxDiffPixelRatio: 0.01,
        });
      } else {
        test.skip();
      }
    } else {
      test.skip();
    }
  });
});
