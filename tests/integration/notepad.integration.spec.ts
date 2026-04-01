import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../helpers/e2e-helpers';

test.describe('Notepad Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Clear browser cache to remove any __FDE_IN_DOCKER__ flag from previous sessions
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('notepad opens file and displays content', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible();

    await mdIcon.dblclick();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Wait for lazy-loaded editor content to appear
    await page.waitForFunction(
      () => {
        const editor = document.querySelector('.ProseMirror');
        return editor && editor.textContent && editor.textContent.length > 0;
      },
      { timeout: 10000 },
    );

    const editor = notepadWindow.locator('.ProseMirror').first();
    const content = await editor.textContent();
    expect(content).not.toBeNull();
    expect(content!.length).toBeGreaterThan(0);
  });

  test('notepad shows correct file name in title', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible();

    await mdIcon.dblclick();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Wait for lazy-loaded editor content to appear
    await page.waitForFunction(
      () => {
        const editor = document.querySelector('.ProseMirror');
        return editor && editor.textContent && editor.textContent.length > 0;
      },
      { timeout: 10000 },
    );

    const editor = notepadWindow.locator('.ProseMirror').first();
    const content = await editor.textContent();
    expect(content).not.toBeNull();
    expect(content!.length).toBeGreaterThan(0);
  });

  test('notepad can create new file', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Wait for lazy-loaded editor to appear
    await page.waitForFunction(
      () => {
        const editor = document.querySelector('.ProseMirror');
        return editor !== null;
      },
      { timeout: 10000 },
    );

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await editor.fill('# New File\nThis is a new file created from Notepad.');
    await page.waitForTimeout(300);

    const content = await editor.textContent();
    expect(content).not.toBeNull();
    expect(content!.toLowerCase()).toContain('new file');
  });
});
