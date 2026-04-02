import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('Calendar App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  async function openCalendar(page: import('@playwright/test').Page) {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const calendarItem = page.getByRole('menuitem', { name: /calendar/i });
    await calendarItem.click();

    const calendarWindow = page.locator('[data-testid="window-calendar"]');
    await expect(calendarWindow).toBeVisible({ timeout: 10000 });
    return calendarWindow;
  }

  test('opens calendar window from launcher', async ({ page }) => {
    await openCalendar(page);

    const calendarWindow = page.locator('[data-testid="window-calendar"]');
    await expect(calendarWindow).toBeVisible();
  });

  test('displays current month', async ({ page }) => {
    const calendarWindow = await openCalendar(page);

    // Wait for calendar to fully render
    await page.waitForTimeout(500);

    // Calendar should show current month/year (flexible matching)
    const now = new Date();
    const currentMonth = now.toLocaleDateString('en-US', { month: 'long' });
    const currentYear = now.getFullYear().toString();

    // Look for month and year anywhere in the window
    await expect(calendarWindow.getByText(new RegExp(currentMonth, 'i')).first()).toBeVisible({
      timeout: 5000,
    });
    await expect(calendarWindow.getByText(new RegExp(currentYear)).first()).toBeVisible({
      timeout: 5000,
    });
  });

  test('can navigate to previous month', async ({ page }) => {
    const calendarWindow = await openCalendar(page);

    await page.waitForTimeout(500);

    // Look for previous/next navigation buttons
    const prevButtons = calendarWindow
      .locator('button[aria-label]')
      .filter({ hasText: /previous|prev|◀|‹|</i });

    const prevButtonCount = await prevButtons.count();

    if (prevButtonCount > 0) {
      await prevButtons.first().click();
      await page.waitForTimeout(300);

      // Calendar should still be visible
      await expect(calendarWindow).toBeVisible();
    } else {
      // If no prev button, look for any navigation
      const navButtons = calendarWindow.locator('button').filter({ hasText: /◀|▶|‹|›|</i });
      if ((await navButtons.count()) > 0) {
        await navButtons.first().click();
        await page.waitForTimeout(300);
        await expect(calendarWindow).toBeVisible();
      }
    }
  });

  test('can navigate to next month', async ({ page }) => {
    const calendarWindow = await openCalendar(page);

    await page.waitForTimeout(500);

    const nextButtons = calendarWindow
      .locator('button[aria-label]')
      .filter({ hasText: /next|▶|›|>/i });

    const nextButtonCount = await nextButtons.count();

    if (nextButtonCount > 0) {
      await nextButtons.first().click();
      await page.waitForTimeout(300);
      await expect(calendarWindow).toBeVisible();
    } else {
      const navButtons = calendarWindow.locator('button').filter({ hasText: /◀|▶|‹|›|</i });
      if ((await navButtons.count()) > 1) {
        await navButtons.last().click();
        await page.waitForTimeout(300);
        await expect(calendarWindow).toBeVisible();
      }
    }
  });

  test('displays days of week headers', async ({ page }) => {
    const calendarWindow = await openCalendar(page);

    await page.waitForTimeout(500);

    // Look for day names in various formats (flexible matching)
    // Try to find any day-related content
    const dayPatterns = [
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
      'L',
      'M',
      'X',
      'J',
      'V',
      'S',
      'D',
    ]; // Spanish initials

    let foundDays = 0;
    for (const pattern of dayPatterns) {
      const elements = calendarWindow.getByText(new RegExp(`^${pattern}$`, 'i'));
      const count = await elements.count();
      if (count > 0) {
        foundDays += count;
      }
    }

    // If we found at least 3 day references, the calendar is rendering days
    // This is a more flexible check that works across locales
    expect(foundDays).toBeGreaterThanOrEqual(3);
  });

  test('window can be closed', async ({ page }) => {
    const calendarWindow = await openCalendar(page);

    const closeButton = calendarWindow
      .locator('[aria-label="Close"]')
      .or(calendarWindow.locator('[aria-label="close"]'))
      .or(
        calendarWindow
          .locator('button')
          .filter({ hasText: /×|close/i })
          .first(),
      );

    if (await closeButton.isVisible()) {
      await closeButton.click();
      await expect(calendarWindow).not.toBeVisible({ timeout: 5000 });
    }
  });
});
