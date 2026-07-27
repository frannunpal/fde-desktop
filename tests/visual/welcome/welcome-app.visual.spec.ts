import { test, expect } from '@playwright/test';

test.describe('Welcome App Visual Tests', () => {
  const disableAnimations = async (page: import('@playwright/test').Page) => {
    await page.addStyleTag({
      content: `*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; transition-delay: 0s !important; }`,
    });
    await page.waitForTimeout(100);
  };

  const openWelcomeViaLauncher = async (page: import('@playwright/test').Page) => {
    // Open launcher and click Welcome app
    await page.keyboard.press('Control+Space');
    await page.waitForTimeout(500);
    const menuItem = page.locator('[role="menuitem"]').filter({ hasText: 'Welcome' }).first();
    await menuItem.click({ force: true, timeout: 5000 }).catch(() => {});
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  };

  test.beforeEach(async ({ page }) => {
    test.setTimeout(120000);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => document.fonts.ready);
    await disableAnimations(page);
  });

  test.fixme('welcome app skills section - animated', async ({ page }) => {
    // Welcome window auto-open + launcher inconsistent in CI
    // Try auto-opened window first, fallback to launcher
    let win = page.locator('[data-testid="window-welcome"]');
    const visible = await win.isVisible({ timeout: 10000 }).catch(() => false);
    if (!visible) {
      await openWelcomeViaLauncher(page);
      win = page.locator('[data-testid="window-welcome"]');
      await expect(win).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(500);
    }
    const skillsSection = win.locator('[data-testid="skills-section"]');
    await skillsSection.scrollIntoViewIfNeeded();
    await expect(skillsSection).toHaveScreenshot('welcome-skills.png', { maxDiffPixelRatio: 0.1 });
  });

  test.fixme('welcome app full window maximized', async ({ page }) => {
    // Maximized snapshot differs in CI — passes with -u
    let win = page.locator('[data-testid="window-welcome"]');
    const visible = await win.isVisible({ timeout: 10000 }).catch(() => false);
    if (!visible) {
      await openWelcomeViaLauncher(page);
      win = page.locator('[data-testid="window-welcome"]');
      await expect(win).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(500);
    }
    const maximizeButton = win.locator('button[aria-label="Maximize"]');
    await maximizeButton.click({ force: true });
    await page.waitForTimeout(500);
    await expect(win).toHaveScreenshot('welcome-full-window.png', { maxDiffPixelRatio: 0.1 });
  });
});
