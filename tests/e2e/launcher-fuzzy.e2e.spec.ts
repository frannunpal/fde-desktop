import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow, openLauncher } from '@/Shared/Testing/Utils';

test.describe('Launcher Fuzzy Search E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('fuzzy search finds app by partial name', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    // "cal" should find "Calendar" via fuzzy match (c-a-l in order)
    await searchInput.fill('cal');

    // Calendar should appear in results
    const calendarItem = page.getByRole('menuitem', { name: /calendar/i });
    await expect(calendarItem).toBeVisible({ timeout: 3000 });
  });

  test('fuzzy search finds app with typo', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    // "notpad" (missing 'e') should still find Notepad via fuzzy
    await searchInput.fill('notpad');

    const notepadItem = page.getByRole('menuitem', { name: /notepad/i });
    await expect(notepadItem).toBeVisible({ timeout: 3000 });
  });

  test('fuzzy search matches consecutive characters', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    // "stng" should find Settings (s-t-n-g with missing 'e')
    await searchInput.fill('stng');

    const settingsItem = page.getByRole('menuitem', { name: /settings/i });
    await expect(settingsItem).toBeVisible({ timeout: 3000 });
  });

  test('fuzzy search shows Browse all when nothing matches', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('xyznonexistent');

    // Should show "No apps match" message
    await expect(page.getByText(/no apps match/i)).toBeVisible({ timeout: 3000 });
    // Should show "Browse all" button
    await expect(page.getByRole('button', { name: /browse all/i })).toBeVisible({ timeout: 3000 });
  });

  test('Browse all button clears search and shows all apps', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('xyznonexistent');

    // Click Browse all
    await page.getByRole('button', { name: /browse all/i }).click();

    // Search should be cleared
    expect(await searchInput.inputValue()).toBe('');

    // Apps should be visible again
    const notepadItem = page.getByRole('menuitem', { name: /notepad/i });
    await expect(notepadItem).toBeVisible({ timeout: 3000 });
  });
});
