import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('File Opening Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test.setTimeout(60000);
  test('opening markdown file shows notepad with content', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label*=".md"]').first();

    await page.waitForTimeout(500);
    await mdIcon.dblclick({ force: true });

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(1000);

    await expect(notepadWindow).toHaveScreenshot('notepad-with-markdown-content.png');
  });

  test.setTimeout(60000);
  test('opening image file shows image viewer', async ({ page }) => {
    const imageIcon = page
      .locator(
        '[role="button"][aria-label*=".jpg"], [role="button"][aria-label*=".png"], [role="button"][aria-label*=".jpeg"]',
      )
      .first();

    await page.waitForTimeout(500);
    await imageIcon.dblclick({ force: true });

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    await expect(imageWindow).toHaveScreenshot('image-viewer-with-image.png');
  });

  test('opening PDF file shows PDF viewer', async ({ page }) => {
    const pdfIcon = page.locator('[role="button"][aria-label*=".pdf"]').first();

    await page.waitForTimeout(500);
    await pdfIcon.dblclick({ force: true });

    const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
    await expect(pdfWindow).toBeVisible({ timeout: 5000 });

    await expect(pdfWindow).toHaveScreenshot('pdf-viewer.png');
  });
});
