import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('Uploader App E2E (Web/IndexedDB)', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  async function openUploader(page: import('@playwright/test').Page) {
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const uploaderItem = page.getByRole('menuitem', { name: /uploader/i });
    await uploaderItem.click();

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 10000 });
    return uploaderWindow;
  }

  async function uploadFileAndWait(
    page: import('@playwright/test').Page,
    filePath: string,
  ): Promise<void> {
    const uploaderWindow = page.locator('[data-testid="window-uploader"]');

    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles(filePath);
    await page.waitForTimeout(500);

    // Select destination folder (root) then upload
    await uploaderWindow.locator('[data-testid="uploader-select-folder"]').click();
    await page.waitForTimeout(300);

    // Select root folder in the folder picker
    const folderPicker = page.getByRole('dialog', { name: /select folder/i });
    await expect(folderPicker).toBeVisible({ timeout: 5000 });
    const selectButton = folderPicker.getByRole('button', { name: /select/i }).first();
    await selectButton.click();
    await page.waitForTimeout(500);

    await uploaderWindow.locator('[data-testid="uploader-upload"]').click();

    await expect(uploaderWindow.locator('[data-testid="uploader-open-file"]')).toBeVisible({
      timeout: 30000,
    });
  }

  test('upload image and open in image viewer', async ({ page }) => {
    await openUploader(page);
    await uploadFileAndWait(page, 'public/Images/wallpaper.jpg');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });
  });

  test('upload PDF and open in PDF viewer', async ({ page }) => {
    await openUploader(page);
    await uploadFileAndWait(page, 'public/Desktop/CV_2026_EN.pdf');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const pdfWindow = page.locator('[data-testid="window-pdf"]');
    await expect(pdfWindow).toBeVisible({ timeout: 5000 });
  });

  test('upload markdown and open in notepad', async ({ page }) => {
    await openUploader(page);
    await uploadFileAndWait(page, 'public/Documents/architecture.md');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
  });

  test('upload to specific folder', async ({ page }) => {
    await openUploader(page);
    const uploaderWindow = page.locator('[data-testid="window-uploader"]');

    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles('public/Images/wallpaper.jpg');
    await page.waitForTimeout(500);

    await uploaderWindow.locator('[data-testid="uploader-select-folder"]').click();

    const folderPicker = page.getByRole('dialog', { name: /select folder/i });
    await expect(folderPicker).toBeVisible({ timeout: 5000 });

    // Navigate into Documents folder
    const documentsFolder = folderPicker.getByRole('button', { name: /documents/i }).first();
    await expect(documentsFolder).toBeVisible({ timeout: 5000 });
    await documentsFolder.click();
    await page.waitForTimeout(300);

    const selectButton = folderPicker.getByRole('button', { name: /select/i }).first();
    await selectButton.click();
    await page.waitForTimeout(500);

    await uploaderWindow.locator('[data-testid="uploader-upload"]').click();

    await expect(uploaderWindow.locator('[data-testid="uploader-open-file"]')).toBeVisible({
      timeout: 30000,
    });
  });

  test('show file button opens files app', async ({ page }) => {
    await openUploader(page);
    await uploadFileAndWait(page, 'public/Images/wallpaper.jpg');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-show-file"]').click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
  });

  test('uploaded image is visible in image viewer', async ({ page }) => {
    await openUploader(page);
    await uploadFileAndWait(page, 'public/Images/wallpaper.jpg');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    const img = imageWindow.locator('img');
    await expect(img).toBeVisible({ timeout: 10000 });
  });
});
