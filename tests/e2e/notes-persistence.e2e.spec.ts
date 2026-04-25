import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('Notes Save Persistence E2E', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('saved content persists after page reload', async ({ page }) => {
    // Open existing markdown file
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible({ timeout: 10000 });
    await mdIcon.dblclick();
    await page.waitForTimeout(500);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 10000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    // Wait for initial content to load
    await page.waitForFunction(
      () => {
        const el = document.querySelector('.ProseMirror');
        return el && el.textContent && el.textContent.trim().length > 5;
      },
      { timeout: 10000 }
    );

    // Clear and type new content
    await editor.click();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('# Test Persistence\nThis content should survive reload.');
    await page.waitForTimeout(300);

    // Save via keyboard shortcut (Ctrl+S)
    await page.keyboard.press('Control+s');
    await page.waitForTimeout(500);

    // Verify dirty indicator disappears
    const dirtyIndicator = notepadWindow.locator('[title="Unsaved changes"]');
    await expect(dirtyIndicator).not.toBeVisible({ timeout: 2000 });

    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    // Close welcome window if it appears
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    const welcomeClose = welcomeWindow.locator('[aria-label="Close"]');
    if (await welcomeClose.isVisible()) {
      await welcomeClose.click();
      await page.waitForTimeout(200);
    }

    // Reopen the file
    const mdIconAfterReload = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIconAfterReload).toBeVisible({ timeout: 10000 });
    await mdIconAfterReload.dblclick();

    const notepadWindowAfterReload = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindowAfterReload).toBeVisible({ timeout: 10000 });

    const editorAfterReload = notepadWindowAfterReload.locator('.ProseMirror').first();
    await expect(editorAfterReload).toBeVisible({ timeout: 5000 });

    // Wait for content to load
    await page.waitForFunction(
      () => {
        const el = document.querySelector('.ProseMirror');
        return el && el.textContent && el.textContent.includes('Test Persistence');
      },
      { timeout: 10000 }
    );

    // Verify content persisted
    const content = await editorAfterReload.textContent();
    expect(content).toContain('Test Persistence');
  });

  test('dirty indicator resets after save and reload', async ({ page }) => {
    // Open notepad
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadItem = page.getByRole('menuitem', { name: /notepad/i });
    await notepadItem.click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 10000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    // Type content
    await editor.click();
    await page.keyboard.type('New content for testing');
    await page.waitForTimeout(300);

    // Verify dirty indicator appears
    const dirtyIndicator = notepadWindow.locator('[title="Unsaved changes"]');
    await expect(dirtyIndicator).toBeVisible({ timeout: 2000 });

    // Wait for welcome.md URL to be available for save
    await page.waitForTimeout(500);

    // Save with Ctrl+S
    await page.keyboard.press('Control+s');
    await page.waitForTimeout(500);

    // Verify dirty indicator is gone
    await expect(dirtyIndicator).not.toBeVisible({ timeout: 2000 });
  });
});