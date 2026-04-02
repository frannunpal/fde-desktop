import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Calendar Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('calendar window displays month view', async ({ page }) => {
    await openAppFromLauncher(page, 'calendar');

    const calendarWindow = page.locator('[data-testid="window-calendar"]');
    await expect(calendarWindow).toBeVisible({ timeout: 5000 });

    // Wait for calendar to render
    await page.waitForTimeout(500);

    await expect(calendarWindow).toHaveScreenshot('calendar-month-view.png');
  });

  test('calendar navigation controls visible', async ({ page }) => {
    await openAppFromLauncher(page, 'calendar');

    const calendarWindow = page.locator('[data-testid="window-calendar"]');
    await expect(calendarWindow).toBeVisible({ timeout: 5000 });

    // Check navigation buttons
    const prevButton = calendarWindow.getByLabel(/previous/i);
    const nextButton = calendarWindow.getByLabel(/next/i);

    await expect(prevButton).toBeVisible();
    await expect(nextButton).toBeVisible();

    await page.waitForTimeout(300);
    await expect(calendarWindow).toHaveScreenshot('calendar-navigation.png');
  });

  test('calendar with event creation UI', async ({ page }) => {
    await openAppFromLauncher(page, 'calendar');

    const calendarWindow = page.locator('[data-testid="window-calendar"]');
    await expect(calendarWindow).toBeVisible({ timeout: 5000 });

    // Look for add event button or similar
    const addEventButton = calendarWindow.getByLabel(/add|new|create/i).first();
    if (await addEventButton.isVisible()) {
      await addEventButton.click();
      await page.waitForTimeout(300);
      await expect(calendarWindow).toHaveScreenshot('calendar-event-creation.png');
    }
  });
});
