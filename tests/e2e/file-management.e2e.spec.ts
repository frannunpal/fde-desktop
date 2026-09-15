import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('File Management E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('can open markdown file with notepad', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible({ timeout: 10000 });

    await mdIcon.dblclick();
    await page.waitForTimeout(1000);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 10000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await editor.waitFor({ state: 'visible', timeout: 10000 });

    await page.waitForFunction(
      () => {
        const editor = document.querySelector('.ProseMirror');
        if (!editor) return false;
        const text = editor.textContent || '';
        return text.trim().length > 5;
      },
      { timeout: 30000 },
    );

    const content = await editor.textContent();
    expect(content).not.toBeNull();
    expect(content!.trim().length).toBeGreaterThan(5);
  });

  test('can open PDF file with PDF viewer', async ({ page }) => {
    const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_EN.pdf"]');
    await expect(pdfIcon).toBeVisible({ timeout: 10000 });

    await pdfIcon.dblclick();
    await page.waitForTimeout(1000);

    const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });
  });

  test('can open image file with image viewer', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible({ timeout: 10000 });

    await imageIcon.dblclick();
    await page.waitForTimeout(1000);

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 10000 });
  });

  test('uploaded JPG opens in image viewer with visible image', async ({ page }) => {
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const uploaderItem = page.getByRole('menuitem', { name: /uploader/i });
    await uploaderItem.click();

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles('public/Images/wallpaper.jpg');

    // Upload to root (no folder selection needed)
    const uploadBtn = uploaderWindow.locator('[data-testid="uploader-upload"]');
    await expect(uploadBtn).toBeVisible({ timeout: 5000 });
    await uploadBtn.click();

    const openFileBtn = uploaderWindow.locator('[data-testid="uploader-open-file"]');
    await expect(openFileBtn).toBeVisible({ timeout: 30000 });
    await openFileBtn.click();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    // Wait for image to load — useResolvedUrl converts idb:// → blob URL asynchronously
    const img = imageWindow.locator('img');
    await expect(img).toBeVisible({ timeout: 10000 });
  });

  test('can navigate folders in Files app', async ({ page }) => {
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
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
