import { test, expect } from '@playwright/test';

test.describe('Docker: File Seed', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('folders exist after seed', async ({ page }) => {
    const filesIcon = page.locator('[aria-label*="Files"]').first();
    await filesIcon.dblclick();

    await page.waitForSelector('[data-testid="window-files"], [data-windowid]', {
      timeout: 5000,
    });

    const expectedFolders = ['Desktop', 'Documents', 'Images', 'Games'];

    for (const folder of expectedFolders) {
      const folderElement = page.locator(`text="${folder}"`).first();
      await expect(folderElement, `Folder ${folder} should exist`).toBeVisible({
        timeout: 5000,
      });
    }
  });

  test('seeded files exist in Desktop', async ({ page }) => {
    const desktopFiles = ['CV_2026_English.pdf', 'NotesAppWelcome.md', 'wallpaper.jpg'];

    for (const file of desktopFiles) {
      const icon = page.locator(`[aria-label*="${file}"]`);
      await expect(icon, `File ${file} should be on Desktop`).toBeVisible({
        timeout: 10000,
      });
    }
  });

  test('seeded markdown file opens in Notepad', async ({ page }) => {
    const mdIcon = page.locator('[aria-label*="NotesAppWelcome.md"]').first();
    await mdIcon.dblclick();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
  });

  test('seeded PDF file opens in PDF viewer', async ({ page }) => {
    const pdfIcon = page.locator('[aria-label*="CV_2026_English.pdf"]').first();
    await pdfIcon.dblclick();

    const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
    await expect(pdfWindow).toBeVisible({ timeout: 5000 });
  });

  test('seeded image file opens in ImageViewer', async ({ page }) => {
    const imageIcon = page.locator('[aria-label*="wallpaper.jpg"]').first();
    await imageIcon.dblclick();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });
  });
});
