import { test, expect } from '@playwright/test';

test.describe.serial('Docker: Uploader App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.afterEach(async ({ page }) => {
    const testFiles = ['wallpaper.jpg', 'architecture.md', 'sample-image.png', 'CV_2026_ES_v4.pdf'];
    for (const file of testFiles) {
      await page.request
        .delete(`http://localhost:5173/api/fs?path=${encodeURIComponent('/' + file)}`)
        .catch(() => {});
    }
    await page.request
      .delete(`http://localhost:5173/api/fs?path=${encodeURIComponent('/upload-test-folder')}`)
      .catch(() => {});
  });

  async function openUploader(page: import('@playwright/test').Page) {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const uploaderItem = page.getByRole('menuitem', { name: /uploader/i });
    await uploaderItem.click();

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 10000 });
    return uploaderWindow;
  }

  async function uploadFile(
    page: import('@playwright/test').Page,
    filePath: string,
    browserLogs: string[] = [],
  ) {
    const uploaderWindow = page.locator('[data-testid="window-uploader"]');

    // 1. Select file
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles(filePath);
    console.log(`[Test] File selected: ${filePath}`);

    // 2. Wait for file to be loaded
    await page.waitForTimeout(500);

    // 3. Skip folder selection (upload to root)
    await uploaderWindow.locator('[data-testid="uploader-skip-folder"]').click();
    await page.waitForTimeout(300);

    // 4. Click upload button
    await uploaderWindow.locator('[data-testid="uploader-upload"]').click();
    console.log('[Test] Upload button clicked');

    // 5. Wait for completion with better error handling
    const maxWaitTime = 60000; // 60 seconds max
    const checkInterval = 500;
    const maxAttempts = maxWaitTime / checkInterval;
    let completed = false;
    let lastError: string | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      // Check for success
      const openFileBtn = uploaderWindow.locator('[data-testid="uploader-open-file"]');
      if (await openFileBtn.isVisible().catch(() => false)) {
        completed = true;
        console.log(`[Test] Upload completed after ${(attempt * checkInterval) / 1000}s`);
        break;
      }

      // Check for error state
      const errorElement = page.locator('[data-testid="uploader-error"]');
      if (await errorElement.isVisible().catch(() => false)) {
        const errorText = await errorElement.textContent().catch(() => 'Unknown error');
        lastError = errorText || 'Unknown error';
        console.log(`[Test] Upload error: ${lastError}`);
        break;
      }

      await page.waitForTimeout(checkInterval);
    }

    if (!completed) {
      console.log('=== Browser logs during failed upload ===');
      browserLogs.forEach(log => console.log(log));
      console.log('=== End browser logs ===');
      throw new Error(
        lastError
          ? `Upload failed with error: ${lastError}`
          : `Upload did not complete within ${maxWaitTime / 1000} seconds`,
      );
    }

    // Extra wait for server to finish writing
    await page.waitForTimeout(1000);
  }

  async function verifyFileExists(
    page: import('@playwright/test').Page,
    filename: string,
    path: string = '/',
  ): Promise<boolean> {
    const response = await page.request.get(
      `http://localhost:5173/api/fs?action=readdir&path=${encodeURIComponent(path)}`,
    );
    if (!response.ok()) return false;
    const files = await response.json();
    return files.some((f: { name: string }) => f.name === filename);
  }

  test('upload image and verify completion', async ({ page }) => {
    // Capture browser logs for debugging
    const browserLogs: string[] = [];
    page.on('console', msg => {
      browserLogs.push(`[${msg.type()}] ${msg.text()}`);
    });

    await openUploader(page);
    await uploadFile(page, 'public/Images/wallpaper.jpg', browserLogs);

    const exists = await verifyFileExists(page, 'wallpaper.jpg');
    expect(exists).toBe(true);
  });

  test('upload image persists after page reload', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Images/wallpaper.jpg', browserLogs);

    // Verify file exists before reload
    const existsBefore = await verifyFileExists(page, 'wallpaper.jpg');
    expect(existsBefore).toBe(true);

    // Reload and verify persistence
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const existsAfter = await verifyFileExists(page, 'wallpaper.jpg');
    if (!existsAfter) {
      console.log('=== Browser logs ===\n' + browserLogs.join('\n'));
    }
    expect(existsAfter).toBe(true);
  });

  test('upload PDF persists after page reload', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Desktop/CV_2026_ES_v4.pdf', browserLogs);

    const existsBefore = await verifyFileExists(page, 'CV_2026_ES_v4.pdf');
    expect(existsBefore).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const existsAfter = await verifyFileExists(page, 'CV_2026_ES_v4.pdf');
    expect(existsAfter).toBe(true);
  });

  test('upload markdown file persists after page reload', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Documents/architecture.md', browserLogs);

    const existsBefore = await verifyFileExists(page, 'architecture.md');
    expect(existsBefore).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const existsAfter = await verifyFileExists(page, 'architecture.md');
    expect(existsAfter).toBe(true);
  });

  test('upload PNG image persists after page reload', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Images/sample-image.png', browserLogs);

    const existsBefore = await verifyFileExists(page, 'sample-image.png');
    expect(existsBefore).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const existsAfter = await verifyFileExists(page, 'sample-image.png');
    expect(existsAfter).toBe(true);
  });

  test('upload to specific folder', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    // Create folder via API
    const folderResponse = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/upload-test-folder' },
    });
    expect(folderResponse.ok()).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    const uploaderWindow = await openUploader(page);

    // Select file
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles('public/Images/wallpaper.jpg');

    await page.waitForTimeout(500);

    // Select folder
    await uploaderWindow.locator('[data-testid="uploader-select-folder"]').click();

    const folderPicker = page.getByRole('dialog', { name: /select folder/i });
    await expect(folderPicker).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const targetFolder = page.getByRole('button', { name: /upload-test-folder/i });
    await expect(targetFolder).toBeVisible({ timeout: 5000 });
    await targetFolder.click();

    await page.waitForTimeout(300);

    const selectButton = folderPicker.getByRole('button', { name: /select/i }).first();
    await selectButton.click();

    await page.waitForTimeout(500);

    // Upload
    await uploaderWindow.locator('[data-testid="uploader-upload"]').click();

    // Wait for completion
    await expect(uploaderWindow.locator('[data-testid="uploader-open-file"]')).toBeVisible({
      timeout: 60000,
    });

    await page.waitForTimeout(1000);

    // Verify file exists in folder
    const response = await page.request.get(
      'http://localhost:5173/api/fs?action=readdir&path=/upload-test-folder',
    );
    expect(response.ok()).toBe(true);
    const files = await response.json();
    expect(files.some((f: { name: string }) => f.name === 'wallpaper.jpg')).toBe(true);
  });

  test('open file after upload shows image viewer', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Images/wallpaper.jpg', browserLogs);

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });
  });

  test('open PDF after upload shows PDF viewer', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Desktop/CV_2026_ES_v4.pdf', browserLogs);

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const pdfWindow = page.locator('[data-testid="window-pdf"]');
    await expect(pdfWindow).toBeVisible({ timeout: 5000 });
  });

  test('open markdown after upload shows notepad', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Documents/architecture.md', browserLogs);

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-open-file"]').click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
  });

  test('show file button opens files app', async ({ page }) => {
    const browserLogs: string[] = [];
    page.on('console', msg => browserLogs.push(`[${msg.type()}] ${msg.text()}`));

    await openUploader(page);
    await uploadFile(page, 'public/Images/wallpaper.jpg', browserLogs);

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await uploaderWindow.locator('[data-testid="uploader-show-file"]').click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
  });
});
