import { test, expect } from '@playwright/test';

test.describe('Welcome App Visual Tests', () => {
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
    await page.waitForTimeout(100);
  };

  test('welcome app hero section - light theme', async ({ page }) => {
    // Set theme BEFORE loading page
    await page.addInitScript(() => {
      localStorage.setItem(
        'fde-desktop:settings',
        JSON.stringify({ state: { theme: { mode: 'light' } } }),
      );
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => document.fonts.ready);

    // Welcome window opens automatically
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 10000 });

    const heroSection = welcomeWindow.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible();

    await disableAnimations(page);
    await expect(heroSection).toHaveScreenshot('welcome-hero-light.png');
  });

  test('welcome app hero section - dark theme', async ({ page }) => {
    // Set theme BEFORE loading page
    await page.addInitScript(() => {
      localStorage.setItem(
        'fde-desktop:settings',
        JSON.stringify({ state: { theme: { mode: 'dark' } } }),
      );
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => document.fonts.ready);

    // Welcome window opens automatically
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 10000 });

    const heroSection = welcomeWindow.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible();

    await disableAnimations(page);
    await expect(heroSection).toHaveScreenshot('welcome-hero-dark.png');
  });

  test('welcome app skills section - animated', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => document.fonts.ready);

    // Welcome window opens automatically
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 10000 });

    const skillsSection = welcomeWindow.locator('[data-testid="skills-section"]');
    await skillsSection.scrollIntoViewIfNeeded();

    await disableAnimations(page);
    await expect(skillsSection).toHaveScreenshot('welcome-skills.png');
  });

  test('welcome app full window maximized', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => document.fonts.ready);

    // Welcome window opens automatically
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 10000 });

    // Maximize the window
    const maximizeButton = welcomeWindow.locator('button[aria-label="Maximize"]');
    await maximizeButton.click();
    await page.waitForTimeout(300);

    await disableAnimations(page);
    await expect(welcomeWindow).toHaveScreenshot('welcome-full-window.png');
  });
});
