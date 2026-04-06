import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';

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

  const openWelcomeApp = async (page: import('@playwright/test').Page) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });
    return welcomeWindow;
  };

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => document.fonts.ready);
    await closeDefaultWelcomeWindow(page);
  });

  test('welcome app skills section - animated', async ({ page }) => {
    const welcomeWindow = await openWelcomeApp(page);
    const skillsSection = welcomeWindow.locator('[data-testid="skills-section"]');
    await skillsSection.scrollIntoViewIfNeeded();

    await disableAnimations(page);
    await expect(skillsSection).toHaveScreenshot('welcome-skills.png');
  });

  test('welcome app full window maximized', async ({ page }) => {
    const welcomeWindow = await openWelcomeApp(page);

    const maximizeButton = welcomeWindow.locator('button[aria-label="Maximize"]');
    await maximizeButton.click();
    await page.waitForTimeout(300);

    await disableAnimations(page);
    await expect(welcomeWindow).toHaveScreenshot('welcome-full-window.png');
  });
});
