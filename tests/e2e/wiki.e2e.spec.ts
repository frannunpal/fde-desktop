import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow, openAppFromLauncher } from '@/Shared/Testing/Utils';
import { clearBrowserCache } from '../helpers/e2e-helpers';

test.describe('Wiki App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('can open wiki from launcher', async ({ page }) => {
    await openAppFromLauncher(page, 'wiki');

    const wikiWindow = page.locator('[data-testid="window-wiki"]');
    await expect(wikiWindow).toBeVisible({ timeout: 5000 });
  });

  test('wiki window contains an iframe', async ({ page }) => {
    await openAppFromLauncher(page, 'wiki');

    const wikiWindow = page.locator('[data-testid="window-wiki"]');
    await expect(wikiWindow).toBeVisible({ timeout: 5000 });

    const iframe = wikiWindow.locator('iframe[title="FDE Desktop Wiki"]');
    await expect(iframe).toBeVisible({ timeout: 5000 });
  });

  test('wiki iframe loads without error', async ({ page }) => {
    await openAppFromLauncher(page, 'wiki');

    const wikiWindow = page.locator('[data-testid="window-wiki"]');
    await expect(wikiWindow).toBeVisible({ timeout: 5000 });

    const iframe = wikiWindow.locator('iframe[title="FDE Desktop Wiki"]');
    await expect(iframe).toBeVisible();

    const src = await iframe.getAttribute('src');
    expect(src).toContain('wiki/index.html');
  });

  test('wiki window can be minimized', async ({ page }) => {
    await openAppFromLauncher(page, 'wiki');

    const wikiWindow = page.locator('[data-testid="window-wiki"]');
    await expect(wikiWindow).toBeVisible({ timeout: 5000 });

    const minimizeBtn = wikiWindow.locator('[aria-label="Minimize"]');
    await minimizeBtn.click();

    await expect(wikiWindow).not.toBeVisible();
  });

  test('wiki appears in taskbar when open', async ({ page }) => {
    await openAppFromLauncher(page, 'wiki');

    const taskbar = page.locator('[aria-label="Taskbar"]');
    await expect(taskbar).toBeVisible();

    const wikiTaskbarBtn = taskbar.locator('button[aria-label="Wiki"][data-active="true"]');
    await expect(wikiTaskbarBtn).toBeVisible({ timeout: 5000 });
  });
});
