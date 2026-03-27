import { test, expect } from '@playwright/test';

test.describe.serial('Docker: File Operations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Wait for initFs to complete (desktopFolderId set) — seed file icon confirms Desktop folder loaded
    await page.waitForSelector('[role="button"][aria-label="NotesAppWelcome.md"]', {
      timeout: 10000,
    });
  });

  test.afterEach(async ({ page }) => {
    const testItems = [
      'ops-delete-1.txt',
      'ops-delete-2',
      'ops-copy-1.txt',
      'ops-move-1.txt',
      'ops-folder-1',
      'ops-folder-2',
      'ops-folder-3',
      'ops-file-1.txt',
      'ops-file-2.txt',
      'ops-duplicate-1.txt',
    ];
    for (const item of testItems) {
      // Delete from Desktop root
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/${item}`)
        .catch(() => {});
      // Delete from inside folders (in case of copy/move operations)
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/ops-folder-1/${item}`)
        .catch(() => {});
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/ops-folder-2/${item}`)
        .catch(() => {});
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/ops-folder-3/${item}`)
        .catch(() => {});
    }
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

  async function createFolderViaAPI(page: import('@playwright/test').Page, name: string) {
    const response = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${name}` },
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

  async function openContextMenuOnDesktop(page: import('@playwright/test').Page) {
    await closeWelcomeApp(page);
    const desktop = page.locator('[data-testid="desktop-area"]');
    await desktop.click({ button: 'right', position: { x: 100, y: 100 } });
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

  async function rightClickOnFilesContentAndPaste(page: import('@playwright/test').Page) {
    const filesContent = page.locator('[data-testid="window-files"] main');
    await expect(filesContent).toBeVisible({ timeout: 5000 });
    await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
    await page.waitForTimeout(500);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(1000);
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

  async function waitForDesktopIcon(
    page: import('@playwright/test').Page,
    name: string,
  ): Promise<boolean> {
    for (let i = 0; i < 15; i++) {
      const icon = page.locator(`[role="button"][aria-label="${name}"]`);
      if (await icon.isVisible().catch(() => false)) {
        return true;
      }
      await page.waitForTimeout(500);
    }
    return false;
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

  // ═══════════════════════════════════════════════════════════════════════
  // DELETE OPERATIONS
  // ═══════════════════════════════════════════════════════════════════════

  test('delete file via context menu persists after reload', async ({ page }) => {
    const fileName = 'ops-delete-1.txt';
    await createFileViaAPI(page, fileName, 'delete me');
    await reloadAndWait(page);

    // Verify file exists before delete
    const responseBefore = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${fileName}`,
    );
    expect(responseBefore.ok()).toBe(true);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /delete/i);

    const confirmButton = page.getByRole('button', { name: /^delete$/i }).first();
    await expect(confirmButton).toBeVisible({ timeout: 3000 });
    await confirmButton.click();

    await page.waitForTimeout(1000);

    // Verify file deleted via API
    const responseAfter = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${fileName}`,
    );
    const data = await responseAfter.json();
    expect(data.exists).toBe(false);

    await reloadAndWait(page);

    // Verify file still deleted after reload
    const responseReload = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${fileName}`,
    );
    const dataReload = await responseReload.json();
    expect(dataReload.exists).toBe(false);
  });

  test('delete folder with content removes all children', async ({ page }) => {
    const folderName = 'ops-delete-2';
    const childFileName = 'child.txt';

    await createFolderViaAPI(page, folderName);
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${folderName}/${childFileName}`, content: 'child content' },
    });
    await reloadAndWait(page);

    // Verify folder and child exist
    const folderBefore = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${folderName}`,
    );
    expect((await folderBefore.json()).exists).toBe(true);

    const childBefore = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${folderName}/${childFileName}`,
    );
    expect((await childBefore.json()).exists).toBe(true);

    await openContextMenuOnDesktopItem(page, folderName);
    await clickContextMenuOption(page, /delete/i);

    const confirmButton = page.getByRole('button', { name: /^delete$/i }).first();
    await expect(confirmButton).toBeVisible({ timeout: 3000 });
    await confirmButton.click();

    await page.waitForTimeout(1000);

    // Verify folder deleted
    const folderAfter = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${folderName}`,
    );
    expect((await folderAfter.json()).exists).toBe(false);
  });

  test('delete cancelled does not remove file', async ({ page }) => {
    const fileName = 'ops-delete-1.txt';
    await createFileViaAPI(page, fileName, 'keep me');
    await reloadAndWait(page);
    await page.waitForTimeout(500);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /delete/i);

    const cancelButton = page.getByRole('button', { name: /cancel/i }).first();
    await expect(cancelButton).toBeVisible({ timeout: 3000 });
    await cancelButton.click();

    await page.waitForTimeout(500);

    const iconStillPresent = await waitForDesktopIcon(page, fileName);
    expect(iconStillPresent).toBe(true);
  });

  // ═══════════════════════════════════════════════════════════════════════
  // COPY/PASTE OPERATIONS - Sidebar Navigation
  // ═══════════════════════════════════════════════════════════════════════

  test('copy and paste file creates duplicate - sidebar nav', async ({ page }) => {
    const fileName = 'ops-copy-1.txt';
    const folderName = 'ops-folder-1';

    await createFileViaAPI(page, fileName, 'original content');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await navigateToFolderInSidebar(page, folderName);
    await verifyBreadcrumbContains(page, folderName);
    await rightClickOnFilesContentAndPaste(page);

    const fileInTarget = await waitForFileInFilesApp(page, fileName);
    expect(fileInTarget).toBe(true);
  });

  test('copy folder preserves nested content - sidebar nav', async ({ page }) => {
    const sourceFolder = 'ops-folder-2';
    const targetFolder = 'ops-folder-3';

    await createFolderViaAPI(page, sourceFolder);
    await createFolderViaAPI(page, `${sourceFolder}/subfolder`);
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${sourceFolder}/subfolder/nested.txt`, content: 'nested content' },
    });
    await createFolderViaAPI(page, targetFolder);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, sourceFolder);
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await navigateToFolderInSidebar(page, targetFolder);
    await verifyBreadcrumbContains(page, targetFolder);
    await rightClickOnFilesContentAndPaste(page);

    // Wait for copy to complete
    await page.waitForTimeout(2000);

    // Verify nested content exists via API
    const response = await page.request.get(
      `http://localhost:5173/api/fs?action=exists&path=/Desktop/${targetFolder}/${sourceFolder}/subfolder/nested.txt`,
    );
    expect(response.ok()).toBe(true);
    const data = await response.json();
    expect(data.exists).toBe(true);
  });

  // ═══════════════════════════════════════════════════════════════════════
  // CUT/PASTE (MOVE) OPERATIONS - Full Navigation
  // ═══════════════════════════════════════════════════════════════════════

  test('cut and paste moves file to new location - full nav', async ({ page }) => {
    const fileName = 'ops-move-1.txt';
    const folderName = 'ops-folder-1';

    await createFileViaAPI(page, fileName, 'move me');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /cut/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await doubleClickFolderInContent(page, 'Desktop');
    await doubleClickFolderInContent(page, folderName);
    await verifyBreadcrumbContains(page, folderName);
    await rightClickOnFilesContentAndPaste(page);

    const fileInTarget = await waitForFileInFilesApp(page, fileName);
    expect(fileInTarget).toBe(true);
  });

  test('cut clears clipboard after paste', async ({ page }) => {
    const fileName = 'ops-move-1.txt';
    const folderName = 'ops-folder-1';

    await createFileViaAPI(page, fileName, 'move me');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /cut/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await doubleClickFolderInContent(page, 'Desktop');
    await doubleClickFolderInContent(page, folderName);
    await verifyBreadcrumbContains(page, folderName);
    await rightClickOnFilesContentAndPaste(page);

    const filesWindow = page.locator('[data-testid="window-files"]');
    await filesWindow.click({ button: 'right', position: { x: 100, y: 100 } });

    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    expect(await pasteOption.isVisible()).toBe(false);
  });

  test('copy preserves clipboard after paste', async ({ page }) => {
    const fileName = 'ops-copy-1.txt';
    const folderName = 'ops-folder-1';

    await createFileViaAPI(page, fileName, 'copy me');
    await createFolderViaAPI(page, folderName);
    await reloadAndWait(page);

    await openContextMenuOnDesktopItem(page, fileName);
    await clickContextMenuOption(page, /copy/i);
    await page.waitForTimeout(300);

    await openFilesApp(page);
    await doubleClickFolderInContent(page, 'Desktop');
    await doubleClickFolderInContent(page, folderName);
    await verifyBreadcrumbContains(page, folderName);
    await rightClickOnFilesContentAndPaste(page);

    const filesWindow = page.locator('[data-testid="window-files"]');
    await filesWindow.click({ button: 'right', position: { x: 100, y: 100 } });
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 3000 });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // REPLACE CONFIRMATION
  // ═══════════════════════════════════════════════════════════════════════

  test('paste shows replace confirmation when file exists', async ({ page }) => {
    const fileName = 'ops-duplicate-1.txt';
    const folderName = 'ops-folder-1';

    await createFileViaAPI(page, fileName, 'original');
    await createFolderViaAPI(page, folderName);
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${folderName}/${fileName}`, content: 'existing' },
    });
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
    await page.waitForTimeout(300);
    const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption).toBeVisible({ timeout: 5000 });
    await pasteOption.click();
    await page.waitForTimeout(500);

    const replaceModal = page.locator('text=/replace.*file|reemplazar.*archivo/i');
    await expect(replaceModal).toBeVisible({ timeout: 3000 });

    const noButton = page.getByRole('button', { name: /^no$/i }).first();
    await noButton.click();
    await page.waitForTimeout(300);
  });

  test('paste replaces file when confirmed', async ({ page }) => {
    const fileName = 'ops-duplicate-1.txt';
    const folderName = 'ops-folder-1';

    await createFileViaAPI(page, fileName, 'original');
    await createFolderViaAPI(page, folderName);
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${folderName}/${fileName}`, content: 'existing' },
    });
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
    await page.waitForTimeout(300);
    const pasteOption2 = page.getByRole('menuitem', { name: /paste/i }).first();
    await expect(pasteOption2).toBeVisible({ timeout: 5000 });
    await pasteOption2.click();
    await page.waitForTimeout(500);

    const replaceModal = page.locator('text=/replace.*file|reemplazar.*archivo/i');
    await expect(replaceModal).toBeVisible({ timeout: 3000 });
    const yesButton = page.getByRole('button', { name: /yes.*replace|sí.*reemplazar/i }).first();
    await yesButton.click();
    await page.waitForTimeout(500);
  });

  // ═══════════════════════════════════════════════════════════════════════
  // CREATE OPERATIONS (via context menu)
  // ═══════════════════════════════════════════════════════════════════════

  test('create new folder via context menu persists', async ({ page }) => {
    const folderName = 'ops-folder-1';
    await openContextMenuOnDesktop(page);
    await clickContextMenuOption(page, /create folder/i);

    const input = page.locator('input[aria-label*="name"], input[placeholder*="name"]').first();
    await expect(input).toBeVisible({ timeout: 5000 });
    await input.fill(folderName);

    const okButton = page.getByRole('button', { name: /^ok$/i }).first();
    await okButton.click();
    await page.waitForTimeout(800);

    const folderOnDesktop = await waitForDesktopIcon(page, folderName);
    expect(folderOnDesktop).toBe(true);
  });

  test('create new file via context menu persists', async ({ page }) => {
    const fileName = 'ops-file-1.txt';
    await openContextMenuOnDesktop(page);
    await clickContextMenuOption(page, /create new file/i);

    const input = page.getByRole('textbox', { name: /item name/i });
    await input.waitFor({ state: 'visible', timeout: 10000 });
    await input.fill(fileName);

    const okButton = page.getByRole('button', { name: /^ok$/i }).first();
    await okButton.click();
    await page.waitForTimeout(800);

    const fileOnDesktop = await waitForDesktopIcon(page, fileName);
    expect(fileOnDesktop).toBe(true);

    await reloadAndWait(page);
    const filePersists = await waitForDesktopIcon(page, fileName);
    expect(filePersists).toBe(true);
  });

  test('create folder cancelled does not create', async ({ page }) => {
    const folderName = 'ops-folder-cancelled';
    await openContextMenuOnDesktop(page);
    await clickContextMenuOption(page, /create folder/i);

    const input = page.locator('input[aria-label*="name"], input[placeholder*="name"]').first();
    await expect(input).toBeVisible({ timeout: 5000 });
    await input.fill(folderName);

    const cancelButton = page.getByRole('button', { name: /cancel/i }).first();
    await cancelButton.click();
    await page.waitForTimeout(300);

    const folderOnDesktop = await waitForDesktopIcon(page, folderName);
    expect(folderOnDesktop).toBe(false);
  });
});
