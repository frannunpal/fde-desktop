import { test, expect } from '@playwright/test';
import { closeWelcomeApp } from '../helpers/docker-helpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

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
    await openAppFromLauncher(page, 'Terminal');

    // Wait for window to appear (lazy loaded)
    await page.waitForSelector('[data-testid="window-terminal"]', { timeout: 10000 });

    const terminalWindow = page.locator('[data-testid="window-terminal"]');
    await expect(terminalWindow).toBeVisible({ timeout: 10000 });

    // In Docker, XTermTerminal renders — not-supported state should NOT be visible
    const notSupported = terminalWindow.locator('[data-testid="terminal-not-supported"]');
    await expect(notSupported).not.toBeVisible({ timeout: 3000 });

    // XTerm container should be present
    const xtermContainer = terminalWindow.locator('[data-testid="xterm-terminal"]');
    await expect(xtermContainer).toBeVisible({ timeout: 10000 });

    // Wait for the WebSocket PTY connection to be established (status indicator turns "connected")
    const statusIndicator = terminalWindow.locator('[data-status="connected"]');
    await expect(statusIndicator).toBeVisible({ timeout: 15000 });

    // Give xterm time to render the shell prompt
    await page.waitForTimeout(1500);

    await expect(terminalWindow).toHaveScreenshot('terminal-docker.png');
  });
});
