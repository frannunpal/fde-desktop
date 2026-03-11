import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Welcome App Visual Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('welcome app hero section - light theme', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem(
        'fran-desktop:settings',
        JSON.stringify({
          state: { theme: { mode: 'light' } },
        }),
      );
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);

    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const heroSection = welcomeWindow.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible();

    await page.waitForTimeout(500);

    await expect(heroSection).toHaveScreenshot('welcome-hero-light.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('welcome app hero section - dark theme', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem(
        'fran-desktop:settings',
        JSON.stringify({
          state: { theme: { mode: 'dark' } },
        }),
      );
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);

    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const heroSection = welcomeWindow.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible();

    await page.waitForTimeout(500);

    await expect(heroSection).toHaveScreenshot('welcome-hero-dark.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('welcome app skills section - animated', async ({ page }) => {
    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const skillsSection = welcomeWindow.locator('[data-testid="skills-section"]');
    await skillsSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);

    await expect(skillsSection).toHaveScreenshot('welcome-skills.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('welcome app full window', async ({ page }) => {
    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    await expect(welcomeWindow).toHaveScreenshot('welcome-full-window.png', {
      maxDiffPixelRatio: 0.02,
    });
  });
});
