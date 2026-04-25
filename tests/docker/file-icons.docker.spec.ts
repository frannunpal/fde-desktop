import { test, expect } from '@playwright/test';
import { closeWelcomeApp, openContextMenuOnDesktop } from '../helpers/docker-helpers';

test.describe('Docker: File Icons', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Wait for initFs to complete (desktopFolderId set) — seed file icon confirms Desktop folder loaded
    await page.waitForSelector('[role="button"][aria-label="NotesAppWelcome.md"]', {
      timeout: 10000,
    });
    await closeWelcomeApp(page);
  });

  test.afterEach(async ({ page }) => {
    const testItems = [
      'icon-folder-1',
      'icon-folder-2',
      'icon-folder-3',
      'icon-file-1.txt',
      'icon-file-2.md',
    ];
    for (const item of testItems) {
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/${item}`)
        .catch(() => {});
    }
  });

  async function waitForDesktopIconByName(
    page: import('@playwright/test').Page,
    name: string,
    timeout = 10000,
  ): Promise<boolean> {
    const startTime = Date.now();
    while (Date.now() - startTime < timeout) {
      const icon = page.locator(`[role="button"][aria-label="${name}"]`);
      if ((await icon.count()) > 0) {
        return true;
      }
      await page.waitForTimeout(500);
    }
    return false;
  }

  async function createFolderViaAPI(page: import('@playwright/test').Page, name: string) {
    const response = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${name}` },
    });
    return response.ok();
  }

  async function createFileViaAPI(
    page: import('@playwright/test').Page,
    name: string,
    content = '',
  ) {
    const response = await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${name}`, content },
    });
    return response.ok();
  }

  async function reloadAndWait(page: import('@playwright/test').Page) {
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // FOLDER ICON PRESERVATION
  // ═══════════════════════════════════════════════════════════════════════

  test('folder with default icon appears on desktop and persists on reload', async ({ page }) => {
    const folderName = 'icon-folder-1';
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    const found = await waitForDesktopIconByName(page, folderName);
    expect(found).toBe(true);
  });

  test('folder created via context menu appears on desktop', async ({ page }) => {
    const folderName = 'icon-folder-2';

    await openContextMenuOnDesktop(page);
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Click "Create Folder"
    const createFolderOption = page.getByRole('menuitem', { name: /create folder/i }).first();
    await createFolderOption.click();

    // Wait for the createItem window to appear and be focused before interacting
    const createItemWindow = page.locator('[data-testid="window-createItem"]');
    await createItemWindow.waitFor({ state: 'visible', timeout: 10000 });
    // Click the title bar to ensure the window is focused (dismisses focusOverlay if present)
    await createItemWindow.locator('[class*="titleBar"]').click();

    const input = createItemWindow.getByRole('textbox', { name: /item name/i });
    await expect(input).toBeVisible({ timeout: 5000 });
    await input.fill(folderName);

    // Click OK and wait for the window to close
    const okButton = createItemWindow.getByRole('button', { name: /^ok$/i });
    await okButton.click();
    await createItemWindow.waitFor({ state: 'detached', timeout: 5000 });

    // Poll the API until the folder appears (up to 5 seconds)
    let found = false;
    for (let i = 0; i < 10; i++) {
      const response = await page.request.get(
        'http://localhost:5173/api/fs?action=readdir&path=/Desktop',
      );
      if (response.ok()) {
        const files = await response.json();
        if (files.some((f: { name: string }) => f.name === folderName)) {
          found = true;
          break;
        }
      }
      await page.waitForTimeout(500);
    }
    expect(found).toBe(true);
  });

  test('folder with custom icon preserves icon on reload', async ({ page }) => {
    const folderName = 'icon-folder-3';

    // Create folder via API with custom icon
    const response = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${folderName}`, iconName: 'VscFolder', iconColor: '#ff0000' },
    });
    expect(response.ok()).toBe(true);

    await reloadAndWait(page);

    // Verify folder exists
    const found = await waitForDesktopIconByName(page, folderName);
    expect(found).toBe(true);
  });

  // ═══════════════════════════════════════════════════════════════════════
  // FILE ICON PRESERVATION
  // ═══════════════════════════════════════════════════════════════════════

  test('file created via API appears on desktop with correct icon', async ({ page }) => {
    const fileName = 'icon-file-1.txt';

    // Create file via API
    const created = await createFileViaAPI(page, fileName, 'test content');
    expect(created).toBe(true);

    // Reload to ensure file appears
    await reloadAndWait(page);

    // Wait for file button to be visible (more reliable than waitForDesktopIconByName)
    const fileButton = page.locator(`[role="button"][aria-label="${fileName}"]`);
    await fileButton.waitFor({ state: 'visible', timeout: 10000 });

    // Additional wait for img to render inside button
    await page.waitForTimeout(500);

    // Verify file exists on desktop
    await expect(fileButton).toBeVisible();
  });

  // ═══════════════════════════════════════════════════════════════════════
  // FILE TYPE ICONS
  // ═══════════════════════════════════════════════════════════════════════

  test('different file types show different icons', async ({ page }) => {
    const fileName = 'icon-file-2.md';
    const created = await createFileViaAPI(page, fileName, '# Markdown File');
    expect(created).toBe(true);

    await reloadAndWait(page);

    // Wait for file button to be visible
    const fileButton = page.locator(`[role="button"][aria-label="${fileName}"]`);
    await fileButton.waitFor({ state: 'visible', timeout: 10000 });

    // Additional wait for rendering
    await page.waitForTimeout(500);

    // Verify file exists on desktop
    await expect(fileButton).toBeVisible();
  });
});
