import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Welcome App Visual Tests', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  // Helper to disable all animations for visual testing stability
  const disableAnimations = async (page: import('@playwright/test').Page) => {
    await page.addStyleTag({
      content: `
        *, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
          transform: none !important;
          opacity: 1 !important;
        }
      `,
    });
    // Wait for styles to apply
    await page.waitForTimeout(100);
  };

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

    // Wait for fonts to load
    await page.waitForFunction(() => document.fonts.ready);

    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const heroSection = welcomeWindow.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible();

    // Disable animations before screenshot
    await disableAnimations(page);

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

    // Wait for fonts to load
    await page.waitForFunction(() => document.fonts.ready);

    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const heroSection = welcomeWindow.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible();

    // Disable animations before screenshot
    await disableAnimations(page);

    await expect(heroSection).toHaveScreenshot('welcome-hero-dark.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('welcome app skills section - animated', async ({ page }) => {
    // Wait for fonts to load
    await page.waitForFunction(() => document.fonts.ready);

    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const skillsSection = welcomeWindow.locator('[data-testid="skills-section"]');
    await skillsSection.scrollIntoViewIfNeeded();

    // Disable animations before screenshot
    await disableAnimations(page);

    await expect(skillsSection).toHaveScreenshot('welcome-skills.png', {
      maxDiffPixelRatio: 0.02,
    });
  });

  test('welcome app full window', async ({ page }) => {
    // Wait for fonts to load
    await page.waitForFunction(() => document.fonts.ready);

    const welcomeIcon = page.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    // Disable animations before screenshot
    await disableAnimations(page);

    await expect(welcomeWindow).toHaveScreenshot('welcome-full-window.png', {
      maxDiffPixelRatio: 0.02,
    });
  });
});
