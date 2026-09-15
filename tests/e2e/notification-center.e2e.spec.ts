import { test, expect, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

/**
 * The panel auto-opens when a notification arrives during setup, so the trigger
 * may already read "Hide notifications" by the time a test runs. Open it only
 * when it is actually closed.
 */
async function ensurePanelOpen(page: Page): Promise<void> {
  const show = page.locator('[aria-label="Show notifications"]');
  if ((await show.count()) > 0) {
    await show.click();
  }
  await expect(page.locator('[aria-label="Mark all as read"]')).toBeVisible();
}

test.describe('Notification center — system tray (F2.5)', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  test('the tray bell opens the panel with its header actions', async ({ page }) => {
    await expect(
      page.locator('[aria-label="Show notifications"], [aria-label="Hide notifications"]'),
    ).toBeVisible({ timeout: 10000 });

    await ensurePanelOpen(page);

    await expect(page.locator('[aria-label="Hide notifications"]')).toBeVisible();
    await expect(page.locator('[aria-label="Clear all"]')).toBeVisible();
  });

  test('bulk actions are disabled on an empty list and keep the normal cursor', async ({
    page,
  }) => {
    await ensurePanelOpen(page);

    const markAll = page.locator('[aria-label="Mark all as read"]');
    const clearAll = page.locator('[aria-label="Clear all"]');

    // Setup may have produced a notification; drain the list first so the
    // disabled state under test is the real one.
    if (await clearAll.isEnabled()) {
      await clearAll.click();
    }

    await expect(markAll).toBeDisabled();
    await expect(clearAll).toBeDisabled();

    // Regression: Mantine paints disabled ActionIcons with `cursor: not-allowed`.
    expect(await markAll.evaluate(el => getComputedStyle(el).cursor)).toBe('default');
    expect(await clearAll.evaluate(el => getComputedStyle(el).cursor)).toBe('default');
  });
});
