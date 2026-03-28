import { test, expect } from '@playwright/test';
import {
  closeWelcomeApp,
  createFileViaAPI,
  createFolderViaAPI,
  reloadAndWait,
  openFilesApp,
  navigateToFolderInSidebar,
  verifyBreadcrumbContains,
  doubleClickFolderInContent,
  waitForFileInFilesApp,
  openContextMenuOnDesktopItem,
  clickContextMenuOption,
} from '../helpers/docker-helpers';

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
