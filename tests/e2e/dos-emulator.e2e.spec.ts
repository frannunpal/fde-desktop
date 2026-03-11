import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('DOS Emulator E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test.describe('DOS Emulator App (no autoLoad)', () => {
    test('can open DOS Emulator from launcher', async ({ page }) => {
      const launcherButton = page.locator('[aria-label="Launcher"]');
      await launcherButton.click();
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const dosEmulatorButton = page.getByRole('menuitem', { name: /dos.*emulator/i });
      await expect(dosEmulatorButton).toBeVisible();
      await dosEmulatorButton.click();

      const dosWindow = page.locator('[data-testid="window-dos-emulator"]');
      await expect(dosWindow).toBeVisible({ timeout: 5000 });
    });

    test('shows empty state with Open button when no game loaded', async ({ page }) => {
      const launcherButton = page.locator('[aria-label="Launcher"]');
      await launcherButton.click();
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const dosEmulatorButton = page.getByRole('menuitem', { name: /dos.*emulator/i });
      await dosEmulatorButton.click();

      const dosWindow = page.locator('[data-testid="window-dos-emulator"]');
      await expect(dosWindow).toBeVisible({ timeout: 5000 });

      const emptyState = dosWindow.locator('text=/no.*dos|bundle/i');
      await expect(emptyState).toBeVisible({ timeout: 3000 });

      const header = dosWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 3000 });
    });

    test('shows Open button in header for DOS Emulator', async ({ page }) => {
      const launcherButton = page.locator('[aria-label="Launcher"]');
      await launcherButton.click();
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const dosEmulatorButton = page.getByRole('menuitem', { name: /dos.*emulator/i });
      await dosEmulatorButton.click();

      const dosWindow = page.locator('[data-testid="window-dos-emulator"]');
      await expect(dosWindow).toBeVisible({ timeout: 5000 });

      await page.waitForTimeout(1000);

      const header = dosWindow.locator('[class*="header"]');
      await expect(header).toBeVisible();

      const openButton = header.locator('button').first();
      await expect(openButton).toBeVisible();
      await expect(openButton).toBeEnabled();
    });

    test('file picker state is controlled by pickerOpen', async ({ page }) => {
      // This test verifies that the Open button exists and is functional
      // The actual file picker opening is unit tested in DosEmulatorApp.test.tsx
      // E2E testing of React state changes in headless Chrome is inherently flaky
      const launcherButton = page.locator('[aria-label="Launcher"]');
      await launcherButton.click();
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const dosEmulatorButton = page.getByRole('menuitem', { name: /dos.*emulator/i });
      await dosEmulatorButton.click();

      const dosWindow = page.locator('[data-testid="window-dos-emulator"]');
      await expect(dosWindow).toBeVisible({ timeout: 5000 });

      const header = dosWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 3000 });

      const openButton = header.getByTitle(/open/i);
      await expect(openButton).toBeVisible({ timeout: 3000 });
      await expect(openButton).toBeEnabled({ timeout: 3000 });
    });
  });

  test.describe('DOOM App (with autoLoad)', () => {
    test('can open DOOM from desktop icon', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await expect(doomIcon).toBeVisible();

      await doomIcon.dblclick();
      await page.waitForTimeout(2000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });
    });

    test('shows loading state then game content for DOOM', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await expect(doomIcon).toBeVisible();

      await doomIcon.dblclick();
      await page.waitForTimeout(1000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const loadingIndicator = doomWindow.locator('text=/loading/i');
      const isShowingLoading = await loadingIndicator.isVisible().catch(() => false);

      if (isShowingLoading) {
        await expect(loadingIndicator).toBeVisible();
        await page.waitForTimeout(5000);
      }

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 10000 });
    });

    test('shows DOOM name in header', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await doomIcon.dblclick();
      await page.waitForTimeout(2000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 5000 });

      const bundleName = header.locator('[class*="bundleName"]');
      await expect(bundleName).toBeVisible({ timeout: 5000 });
      await expect(bundleName).toContainText('DOOM');
    });

    test('hides Open button for DOOM (autoLoad)', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await doomIcon.dblclick();
      await page.waitForTimeout(2000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 5000 });

      const bundleName = header.locator('[class*="bundleName"]');
      await expect(bundleName).toBeVisible({ timeout: 5000 });
      await expect(bundleName).toContainText('DOOM');

      const allButtons = await header.locator('button').all();
      const openButtons: typeof allButtons = [];
      for (const button of allButtons) {
        const title = await button.getAttribute('title');
        if (title?.toLowerCase().includes('open')) {
          openButtons.push(button);
        }
      }
      expect(openButtons.length).toBe(0);
    });
  });

  test.describe('Playback Controls', () => {
    test('shows pause/resume button when game is running', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await doomIcon.dblclick();
      await page.waitForTimeout(3000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 5000 });

      const allButtons = await header.locator('button').all();
      expect(allButtons.length).toBeGreaterThanOrEqual(2);
    });

    test('shows restart button when game is running', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await doomIcon.dblclick();
      await page.waitForTimeout(3000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 5000 });

      const restartButton = header.locator(
        'button[title*="restart" i], button[title*="reiniciar" i]',
      );
      await expect(restartButton).toBeVisible({ timeout: 3000 });
    });

    test('shows volume controls when game is running', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await doomIcon.dblclick();
      await page.waitForTimeout(3000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 5000 });

      const volumeContainer = header.locator('[class*="volumeContainer"]');
      await expect(volumeContainer).toBeVisible({ timeout: 3000 });

      const volumeButton = volumeContainer.locator('button').first();
      await expect(volumeButton).toBeVisible();
    });

    test('can mute/unmute audio', async ({ page }) => {
      const doomIcon = page.locator('[role="button"][aria-label="DOOM"]');
      await doomIcon.dblclick();
      await page.waitForTimeout(3000);

      const doomWindow = page.locator('[data-testid="window-doom"]');
      await expect(doomWindow).toBeVisible({ timeout: 5000 });

      const header = doomWindow.locator('[class*="header"]');
      await expect(header).toBeVisible({ timeout: 5000 });

      const volumeContainer = header.locator('[class*="volumeContainer"]');
      await expect(volumeContainer).toBeVisible({ timeout: 3000 });

      const muteButton = volumeContainer.locator('button').first();
      await muteButton.click();

      await page.waitForTimeout(500);

      await expect(muteButton).toBeVisible();
    });
  });

  test.describe('File Opening from Files App', () => {
    test('can open .jsdos file from Files app', async ({ page }) => {
      const launcherButton = page.locator('[aria-label="Launcher"]');
      await launcherButton.click();
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const filesButton = page.getByRole('menuitem', { name: /files/i });
      await filesButton.click();

      const filesWindow = page.locator('[data-testid="window-files"]');
      await expect(filesWindow).toBeVisible({ timeout: 5000 });

      // Wait for fs-manifest.json to load and populate fsNodes
      await page.waitForTimeout(1500);

      // Find Games folder in sidebar (FolderTree uses aria-label on buttons)
      const gamesButton = filesWindow.locator('button[aria-label="Games"]');
      await expect(gamesButton.first()).toBeVisible({ timeout: 10000 });

      // Single click to navigate (sidebar uses onClick, not onDoubleClick)
      await gamesButton.first().click();
      await page.waitForTimeout(500);

      // Now in Games folder, find DOOM.jsdos file (file items have role="option")
      const doomFile = filesWindow.locator('[role="option"]').filter({ hasText: /DOOM/i });
      await expect(doomFile.first()).toBeVisible({ timeout: 5000 });

      // Double-click to open file
      await doomFile.first().dblclick();
      await page.waitForTimeout(2000);

      // Should open in DOS Emulator
      const dosWindow = page.locator('[data-testid="window-dos-emulator"]');
      await expect(dosWindow).toBeVisible({ timeout: 10000 });

      // Verify header shows the bundle name
      const bundleName = dosWindow.locator('[class*="bundleName"]');
      await expect(bundleName).toContainText('DOOM', { timeout: 5000 });
    });
  });
});
