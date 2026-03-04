import { test, expect } from '@playwright/test';

test.describe('File Opening Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Wait for desktop icons to load
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
  });

  test('opening markdown file shows notepad with content', async ({ page }) => {
    // Find a markdown file icon on desktop
    const mdIcon = page.locator('[aria-label*=".md"]').first();

    if ((await mdIcon.count()) > 0) {
      // Double-click to open
      await mdIcon.dblclick();

      // Wait for window to appear
      await page.waitForSelector('[data-testid="window-notepad"], [aria-label*="Notepad"]', {
        timeout: 5000,
      });

      // Wait for content to load
      await page.waitForTimeout(1000);

      // Take screenshot of the window
      const notepadWindow = page
        .locator('[data-testid="window-notepad"], [aria-label*="Notepad"]')
        .first();
      await expect(notepadWindow).toHaveScreenshot('notepad-with-markdown-content.png');
    } else {
      // Skip if no markdown file exists
      test.skip();
    }
  });

  test('opening image file shows image viewer', async ({ page }) => {
    // Find an image file icon on desktop
    const imageIcon = page
      .locator('[aria-label*=".jpg"], [aria-label*=".png"], [aria-label*=".jpeg"]')
      .first();

    if ((await imageIcon.count()) > 0) {
      // Double-click to open
      await imageIcon.dblclick();

      // Wait for window to appear
      await page.waitForSelector('[data-testid="window-image-viewer"], [aria-label*="Image"]', {
        timeout: 5000,
      });

      // Take screenshot
      const imageWindow = page
        .locator('[data-testid="window-image-viewer"], [aria-label*="Image"]')
        .first();
      await expect(imageWindow).toHaveScreenshot('image-viewer-with-image.png');
    } else {
      // Skip if no image file exists
      test.skip();
    }
  });

  test('opening PDF file shows PDF viewer', async ({ page }) => {
    // Find a PDF file icon on desktop
    const pdfIcon = page.locator('[aria-label*=".pdf"]').first();

    if ((await pdfIcon.count()) > 0) {
      // Double-click to open
      await pdfIcon.dblclick();

      // Wait for window to appear
      await page.waitForSelector('[data-testid="window-pdf"], [aria-label*="PDF"]', {
        timeout: 5000,
      });

      // Take screenshot
      const pdfWindow = page.locator('[data-testid="window-pdf"], [aria-label*="PDF"]').first();
      await expect(pdfWindow).toHaveScreenshot('pdf-viewer.png');
    } else {
      // Skip if no PDF file exists
      test.skip();
    }
  });
});
