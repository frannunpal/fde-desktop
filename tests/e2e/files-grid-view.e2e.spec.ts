import { test, expect, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

async function openFiles(page: Page) {
  await page.locator('[role="button"][aria-label*="Files" i]').first().dblclick();
  const win = page.locator('[data-testid="window-files"]');
  await expect(win).toBeVisible({ timeout: 10000 });
  return win;
}

test.describe('Files App — grid view (F2.19)', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('the toolbar toggles between list and grid', async ({ page }) => {
    const win = await openFiles(page);
    const toggle = win.locator('[data-testid="files-view-toggle"]');
    await expect(toggle).toBeVisible();

    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  test('grid mode renders thumbnail cards for the seeded folders', async ({ page }) => {
    const win = await openFiles(page);
    await win.locator('[data-testid="files-view-toggle"]').click();

    const grid = win.locator('[class*="_cardGrid_"]');
    await expect(grid).toBeVisible();
    expect(await grid.locator('[class*="_card_"]').count()).toBeGreaterThan(0);
  });
});
