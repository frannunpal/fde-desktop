import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { openLauncher, openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Launcher Folders E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('should display folder structure in launcher', async ({ page }) => {
    await openLauncher(page);

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible({ timeout: 5000 });
  });

  test('should show search input in launcher', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toBeFocused();
  });

  test('should filter apps by search query', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('doom');

    await page.waitForTimeout(100);

    const doomButton = page.getByRole('menuitem', { name: /doom/i });
    await expect(doomButton).toBeVisible({ timeout: 3000 });
  });

  test('should show no results message for invalid search', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('nonexistentapp12345');

    await expect(page.getByText('No apps found')).toBeVisible({ timeout: 3000 });
  });

  test('should clear search when panel closes', async ({ page }) => {
    const launcher = page.locator('[aria-label="Launcher"]');
    await launcher.click();

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('test');

    await launcher.click();
    await page.waitForTimeout(100);

    await launcher.click();

    const newSearchInput = page.getByPlaceholder(/search/i);
    expect(await newSearchInput.inputValue()).toBe('');
  });

  test('should show context menu on right-click', async ({ page }) => {
    const launcher = page.locator('[aria-label="Launcher"]');
    await launcher.click({ button: 'right' });

    const editLauncherOption = page.getByText(/edit launcher/i);
    await expect(editLauncherOption).toBeVisible({ timeout: 3000 });
  });

  test('should open MenuEditApp from context menu', async ({ page }) => {
    const launcher = page.locator('[aria-label="Launcher"]');
    await launcher.click({ button: 'right' });

    const editLauncherOption = page.getByText(/edit launcher/i);
    await editLauncherOption.click();

    await expect(page.locator('[data-testid="window-menuedit"]')).toBeVisible({ timeout: 5000 });
  });

  test('should close launcher on Escape key', async ({ page }) => {
    await openLauncher(page);

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(launcherPanel).not.toBeVisible({ timeout: 3000 });
  });

  test('should close launcher when clicking outside', async ({ page }) => {
    await openLauncher(page);

    const launcherPanel = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(launcherPanel).toBeVisible();

    await page.click('body', { position: { x: 500, y: 500 } });

    await expect(launcherPanel).not.toBeVisible({ timeout: 3000 });
  });

  test('should open app from launcher', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const windows = await page.locator('[data-testid^="window-"]').count();
    expect(windows).toBeGreaterThanOrEqual(1);
  });

  test('should toggle aria-expanded on trigger', async ({ page }) => {
    const launcher = page.locator('[aria-label="Launcher"]');

    expect(await launcher.getAttribute('aria-expanded')).toBe('false');

    await launcher.click();
    expect(await launcher.getAttribute('aria-expanded')).toBe('true');

    await launcher.click();
    expect(await launcher.getAttribute('aria-expanded')).toBe('false');
  });

  test('should auto-expand folder when searching for app inside it', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('github');

    await page.waitForTimeout(200);

    const githubButton = page.getByRole('menuitem', { name: /github/i });
    await expect(githubButton).toBeVisible({ timeout: 3000 });
  });

  test('should auto-expand Games folder when searching for doom', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('doom');

    await page.waitForTimeout(200);

    const doomButton = page.getByRole('menuitem', { name: /doom/i });
    await expect(doomButton).toBeVisible({ timeout: 3000 });
  });

  test('should display predefined folders with translated names', async ({ page }) => {
    await openLauncher(page);

    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.clear();

    await page.waitForTimeout(100);

    const gamesSection = page.getByText(/games/i);
    await expect(gamesSection.first()).toBeVisible({ timeout: 3000 });
  });

  test('should reset folder expansion when launcher closes after search', async ({ page }) => {
    const launcher = page.locator('[aria-label="Launcher"]');

    // Open launcher
    await launcher.click();

    // Search for something that expands a folder
    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('doom');
    await page.waitForTimeout(200);

    // Games folder should be expanded (showing DOOM app)
    const doomButton = page.getByRole('menuitem', { name: /doom/i });
    await expect(doomButton).toBeVisible({ timeout: 3000 });

    // Close the launcher
    await launcher.click();
    await page.waitForTimeout(100);

    // Reopen the launcher
    await launcher.click();

    // Search input should be empty
    const newSearchInput = page.getByPlaceholder(/search/i);
    expect(await newSearchInput.inputValue()).toBe('');

    // All folders should be collapsed - DOOM should not be visible directly
    // (it would only be visible if the Games folder was expanded)
    const gamesButton = page.getByRole('button', { name: /games/i });
    await expect(gamesButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('should reset folder expansion when launcher closes after manual toggle', async ({
    page,
  }) => {
    const launcher = page.locator('[aria-label="Launcher"]');

    // Open launcher
    await launcher.click();

    // Click on Games folder to expand it
    const gamesButton = page.getByRole('button', { name: /games/i });
    await gamesButton.click();
    await page.waitForTimeout(100);

    // Games folder should be expanded
    await expect(gamesButton).toHaveAttribute('aria-expanded', 'true');

    // Close the launcher
    await launcher.click();
    await page.waitForTimeout(100);

    // Reopen the launcher
    await launcher.click();

    // Games folder should be collapsed again
    const gamesButtonAgain = page.getByRole('button', { name: /games/i });
    await expect(gamesButtonAgain).toHaveAttribute('aria-expanded', 'false');
  });
});
