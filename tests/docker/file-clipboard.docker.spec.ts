import { test, expect } from '@playwright/test';

test.describe.serial('Docker: File Clipboard Operations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Clear persisted clipboard, filesCurrentFolderId and icons, then reload so store
    // rehydrates with clean state (must reload after modifying localStorage)
    await page.evaluate(() => {
      try {
        const raw = localStorage.getItem('fran-desktop');
        if (raw) {
          const state = JSON.parse(raw);
          if (state?.state) {
            state.state.clipboard = { content: [], action: null };
            state.state.filesCurrentFolderId = null;
            state.state.icons = [];
            localStorage.setItem('fran-desktop', JSON.stringify(state));
          }
        }
      } catch (e) {
        console.error('[beforeEach] Failed to reset localStorage state:', e);
      }
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    // Wait for initFs to complete (desktopFolderId set) — seed file icon confirms Desktop folder loaded
    await page.waitForSelector('[role="button"][aria-label="NotesAppWelcome.md"]', {
      timeout: 10000,
    });
    await closeWelcomeApp(page);
  });

  test.afterEach(async ({ page }) => {
    // Clean up all test files
    const testItems = [
      'clipboard-file-1.txt',
      'clipboard-file-2.txt',
      'clipboard-file-3.txt',
      'clipboard-folder-1',
      'clipboard-folder-2',
      'clipboard-folder-3',
      'move-file-1.txt',
      'move-folder-1',
    ];
    for (const item of testItems) {
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/${item}`)
        .catch(() => {});
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/move-folder-1/${item}`)
        .catch(() => {});
      // Also clean from Documents in case wrong-folder paste happened
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Documents/${item}`)
        .catch(() => {});
    }
    // Restore seed files if accidentally moved out of Desktop
    const seedFiles = ['NotesAppWelcome.md', 'CV_2026_English.pdf', 'wallpaper.jpg'];
    for (const seed of seedFiles) {
      const desktopFiles = await page.request
        .get('http://localhost:5173/api/fs?action=readdir&path=/Desktop')
        .then(r => r.json() as Promise<{ name: string }[]>)
        .catch(() => [] as { name: string }[]);
      if (!desktopFiles.some(f => f.name === seed)) {
        await page.request
          .get(
            `http://localhost:5173/api/fs?action=move&oldPath=${encodeURIComponent(`/Documents/${seed}`)}&newPath=${encodeURIComponent(`/Desktop/${seed}`)}`,
          )
          .catch(() => {});
      }
    }
    // Clear persisted clipboard, filesCurrentFolderId and icons to prevent cross-test contamination
    await page.evaluate(() => {
      try {
        const raw = localStorage.getItem('fran-desktop');
        if (raw) {
          const state = JSON.parse(raw);
          if (state?.state) {
            state.state.clipboard = { content: [], action: null };
            state.state.filesCurrentFolderId = null;
            state.state.icons = [];
            localStorage.setItem('fran-desktop', JSON.stringify(state));
          }
        }
      } catch (e) {
        console.error('[afterEach] Failed to reset localStorage state:', e);
      }
    });
  });

  async function closeWelcomeApp(page: import('@playwright/test').Page) {
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    const isWelcomeVisible = await welcomeWindow.isVisible().catch(() => false);
    if (isWelcomeVisible) {
      const closeButton = welcomeWindow.locator('[aria-label="Close"]').first();
      await closeButton.click().catch(() => {});
      await page.waitForTimeout(300);
    }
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

  async function openContextMenuOnDesktopItem(
    page: import('@playwright/test').Page,
    itemName: string,
  ) {
    await closeWelcomeApp(page);
    const icon = page.locator(`[role="button"][aria-label="${itemName}"]`);
    await expect(icon).toBeVisible({ timeout: 10000 });
    await icon.click({ button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
  }

  async function clickContextMenuOption(page: import('@playwright/test').Page, optionName: RegExp) {
    const option = page.getByRole('menuitem', { name: optionName }).first();
    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();
    await page.waitForTimeout(500);
  }

  async function openFilesApp(page: import('@playwright/test').Page) {
    const filesIcon = page.locator('[aria-label="Files"]');
    await filesIcon.dblclick();
    await page.waitForSelector('[data-testid="window-files"]', { timeout: 10000 });
    await page.waitForTimeout(500);
  }

  async function navigateToFolderInSidebar(
    page: import('@playwright/test').Page,
    folderName: string,
  ) {
    const sidebarNav = page.locator('nav[aria-label="Folder tree"]');
    await expect(sidebarNav).toBeVisible({ timeout: 5000 });
    const folderBtn = sidebarNav.getByRole('button', { name: folderName }).first();
    await expect(folderBtn).toBeVisible({ timeout: 5000 });
    await folderBtn.click();
    await page.waitForTimeout(800);
  }

  async function verifyBreadcrumbContains(page: import('@playwright/test').Page, name: string) {
    const breadcrumb = page.getByRole('button', { name: name }).first();
    await expect(breadcrumb).toBeVisible({ timeout: 5000 });
  }

  async function waitForFileInFilesApp(
    page: import('@playwright/test').Page,
    fileName: string,
  ): Promise<boolean> {
    for (let i = 0; i < 15; i++) {
      const fileOption = page.locator(`[role="option"][aria-label*="${fileName}"]`);
      if (await fileOption.isVisible().catch(() => false)) {
        return true;
      }
      await page.waitForTimeout(500);
    }
    return false;
  }

  async function doubleClickFolderInContent(
    page: import('@playwright/test').Page,
    folderName: string,
  ) {
    const filesWindow = page.locator('[data-testid="window-files"]');
    const folderOption = filesWindow.locator(
      `[role="option"][aria-label="Open folder ${folderName}"]`,
    );
    await expect(folderOption).toBeVisible({ timeout: 5000 });
    await folderOption.dblclick();
    await page.waitForTimeout(800);
  }

  async function reloadAndWait(page: import('@playwright/test').Page) {
    await page.reload();
    await page.waitForLoadState('networkidle');
    await closeWelcomeApp(page);
    await page.waitForTimeout(1000);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // COPY/PASTE TESTS - Using unique filenames per test
  // ═══════════════════════════════════════════════════════════════════════

  test('copy from Desktop, paste in FilesApp folder via sidebar', async ({ page }) => {
    const fileName = 'clipboard-file-1.txt';
    const folderName = 'clipboard-folder-1';

    await createFileViaAPI(page, fileName, 'test content');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await navigateToFolderInSidebar(page, folderName);
    await verifyBreadcrumbContains(page, folderName);

    const filesContent = page.locator('[data-testid="window-files"] main');
    await expect(filesContent).toBeVisible({ timeout: 5000 });
    await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(1000);

    // Verify file appears in FilesApp UI
    const fileAppeared = await waitForFileInFilesApp(page, fileName);
    expect(fileAppeared).toBe(true);
  });

  test('copy from Desktop, paste in FilesApp folder via content navigation', async ({ page }) => {
    const fileName = 'clipboard-file-2.txt';
    const folderName = 'clipboard-folder-2';

    await createFileViaAPI(page, fileName, 'test content');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await doubleClickFolderInContent(page, 'Desktop');
    await doubleClickFolderInContent(page, folderName);

    const filesContent = page.locator('[data-testid="window-files"] main');
    await expect(filesContent).toBeVisible({ timeout: 5000 });
    await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(1000);

    const fileAppeared = await waitForFileInFilesApp(page, fileName);
    expect(fileAppeared).toBe(true);
  });

  test('copy from FilesApp, paste on Desktop folder', async ({ page }) => {
    const fileName = 'clipboard-file-3.txt';
    const folderName = 'clipboard-folder-3';

    await createFolderViaAPI(page, folderName);
    await createFileViaAPI(page, `${folderName}/${fileName}`, 'test content');
    await reloadAndWait(page);

    await openFilesApp(page);
    await navigateToFolderInSidebar(page, folderName);

    const fileOption = page.locator(`[role="option"][aria-label*="${fileName}"]`);
    await expect(fileOption).toBeVisible({ timeout: 5000 });
    await fileOption.click({ button: 'right' });
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    const homeBtn = page.getByRole('button', { name: 'Home' }).first();
    await homeBtn.click();
    await page.waitForTimeout(800);

    await doubleClickFolderInContent(page, 'Desktop');

    const filesContent = page.locator('[data-testid="window-files"] main');
    await expect(filesContent).toBeVisible({ timeout: 5000 });
    await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(1000);

    const fileAppeared = await waitForFileInFilesApp(page, fileName);
    expect(fileAppeared).toBe(true);
  });

  test('copy between folders within FilesApp', async ({ page }) => {
    const fileName = 'transfer-file-1.txt';
    const sourceFolder = 'source-folder';
    const targetFolder = 'target-folder';

    await createFolderViaAPI(page, sourceFolder);
    await createFileViaAPI(page, `${sourceFolder}/${fileName}`, 'transfer me');
    await createFolderViaAPI(page, targetFolder);
    await reloadAndWait(page);

    await openFilesApp(page);
    await navigateToFolderInSidebar(page, sourceFolder);

    const fileOption = page.locator(`[role="option"][aria-label*="${fileName}"]`);
    await expect(fileOption).toBeVisible({ timeout: 5000 });
    await fileOption.click({ button: 'right' });
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    await navigateToFolderInSidebar(page, targetFolder);

    const filesContent = page.locator('[data-testid="window-files"] main');
    await expect(filesContent).toBeVisible({ timeout: 5000 });
    await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(1000);

    const fileAppeared = await waitForFileInFilesApp(page, fileName);
    expect(fileAppeared).toBe(true);
  });

  test('cut from Desktop, paste in FilesApp removes from Desktop', async ({ page }) => {
    const fileName = 'move-file-1.txt';
    const folderName = 'move-folder-1';

    // Capture browser logs
    const browserLogs: string[] = [];
    page.on('console', msg => {
      browserLogs.push(`[${msg.type()}] ${msg.text()}`);
    });

    await createFileViaAPI(page, fileName, 'move me');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /cut/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await navigateToFolderInSidebar(page, folderName);

    const filesContent = page.locator('[data-testid="window-files"] main');
    await expect(filesContent).toBeVisible({ timeout: 5000 });
    await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(1000);

    // Verify file appears in target folder
    const fileAppeared = await waitForFileInFilesApp(page, fileName);
    expect(fileAppeared).toBe(true);

    // Verify file no longer on Desktop (reload to check)
    await reloadAndWait(page);
    const desktopFileIcon = page.locator(`[role="button"][aria-label="${fileName}"]`);
    const stillOnDesktop = await desktopFileIcon.isVisible().catch(() => false);

    if (stillOnDesktop) {
      console.log('=== Browser logs ===');
      console.log(browserLogs.join('\n'));
    }

    expect(stillOnDesktop).toBe(false);
  });
});
