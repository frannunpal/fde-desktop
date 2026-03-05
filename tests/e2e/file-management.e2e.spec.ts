import { test, expect } from '@playwright/test';
import { closeDefaultPdfWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('File Management E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultPdfWindow(page);
  });

  test('can open markdown file with notepad', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible();

    await mdIcon.dblclick();
    await page.waitForTimeout(1000);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Wait for editor content to load (ProseMirror is Tiptap's editor class)
    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    // Verify content actually loaded
    const content = await editor.textContent();
    expect(content).not.toBeNull();
    expect(content!.length).toBeGreaterThan(0);
  });

  test('can open PDF file with PDF viewer', async ({ page }) => {
    const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
    await expect(pdfIcon).toBeVisible();

    await pdfIcon.dblclick();
    await page.waitForTimeout(1000);

    const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
    await expect(pdfWindow).toBeVisible({ timeout: 5000 });
  });

  test('can open image file with image viewer', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible();

    await imageIcon.dblclick();
    await page.waitForTimeout(1000);

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });
  });

  test('can navigate folders in Files app', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    const documentsFolder = page.locator('text=/documents/i').first();
    if ((await documentsFolder.count()) > 0) {
      await documentsFolder.dblclick();
      await page.waitForTimeout(500);
    }
  });
});
