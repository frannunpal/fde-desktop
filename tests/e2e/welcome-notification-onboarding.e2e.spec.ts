/**
 * Welcome Notification → Onboarding E2E Tests
 *
 * Tests the flow:
 * 1. WelcomeApp opens (auto-opened on first load)
 * 2. After ~3s, a notification appears in the Taskbar
 * 3. Clicking the notification triggers the onboarding tour
 */
import { test, expect, type Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Setup: Welcome auto-opens on first load. The notification timer (~3s)
 * starts when the component mounts. We just wait for the window to be visible.
 */
async function setupAndOpenWelcome(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('[role="button"][aria-label]', { timeout: 15000 });

  // Welcome auto-opens on first load — wait for it
  await expect(page.locator('[data-testid="window-welcome"]')).toBeVisible({
    timeout: 5000,
  });
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

test.describe('Welcome Notification → Onboarding', () => {
  test.beforeEach(async ({ page }) => {
    await setupAndOpenWelcome(page);
  });

  test('notification appears ~10s after opening Welcome app', async ({ page }) => {
    // Wait for the notification to appear (3s timer + render)
    const tourNotification = page.getByText('Welcome Tour');
    await expect(tourNotification).toBeVisible({ timeout: 15000 });
  });

  test('clicking notification starts the onboarding tour', async ({ page }) => {
    // Wait for notification
    const tourNotification = page.getByText('Welcome Tour');
    await expect(tourNotification).toBeVisible({ timeout: 15000 });

    // Click the notification body
    await tourNotification.click();
    await page.waitForTimeout(500);

    // Tour should have started — step counter "1 / 3" is visible
    await expect(page.getByText('1 / 3')).toBeVisible({ timeout: 5000 });

    // Navigation buttons should be present
    await expect(page.getByText('Prev')).toBeVisible();
    await expect(page.getByText('Skip')).toBeVisible();
    await expect(page.getByText('Next')).toBeVisible();
  });

  test('notification has correct title and message', async ({ page }) => {
    // Wait for notification
    const tourNotification = page.getByText('Welcome Tour');
    await expect(tourNotification).toBeVisible({ timeout: 15000 });

    // Notification message should be visible
    await expect(page.getByText(/guided tour/)).toBeVisible();
  });
});
