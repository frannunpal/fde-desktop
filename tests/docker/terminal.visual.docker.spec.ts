import { test, expect } from '@playwright/test';
import { closeWelcomeApp } from '../helpers/docker-helpers';

test.describe('Docker: Terminal Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label="NotesAppWelcome.md"]', {
      timeout: 10000,
    });
    await closeWelcomeApp(page).catch(() => {});
  });

  test('terminal app shows xterm in docker', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    const terminalItem = page.getByRole('menuitem', { name: /terminal/i });
    await terminalItem.click();

    const terminalWindow = page.locator('[data-testid="window-terminal"]');
    await expect(terminalWindow).toBeVisible({ timeout: 10000 });

    // In Docker, XTermTerminal renders — not-supported state should NOT be visible
    const notSupported = terminalWindow.locator('[data-testid="terminal-not-supported"]');
    await expect(notSupported).not.toBeVisible({ timeout: 3000 });

    // XTerm canvas should be present
    const xtermContainer = terminalWindow.locator('[data-testid="xterm-terminal"]');
    await expect(xtermContainer).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    await expect(terminalWindow).toHaveScreenshot('terminal-docker.png');
  });
});
