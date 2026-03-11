import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Accessibility Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('desktop icons have accessible labels', async ({ page }) => {
    const icons = page.locator('[role="button"][aria-label]');
    const count = await icons.count();

    for (let i = 0; i < Math.min(count, 5); i++) {
      const icon = icons.nth(i);
      const label = await icon.getAttribute('aria-label');
      expect(label).toBeTruthy();
      expect(label?.length).toBeGreaterThan(0);
    }
  });

  test('desktop icons are keyboard focusable', async ({ page }) => {
    const firstIcon = page.locator('[role="button"][aria-label]').first();
    await firstIcon.focus();
    await expect(firstIcon).toBeFocused();
  });

  test('can navigate desktop icons with Tab key', async ({ page }) => {
    const icons = page.locator('[role="button"][aria-label]');
    const count = await icons.count();

    if (count >= 2) {
      await icons.first().focus();
      await page.keyboard.press('Tab');

      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    }
  });

  test('can activate icon with Enter key', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.focus();
    await page.keyboard.press('Enter');

    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
  });

  test('launcher has accessible role', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    const role = await launcherButton.getAttribute('role');
    const hasButtonRole =
      role === 'button' || (await launcherButton.evaluate(el => el.tagName === 'BUTTON'));
    expect(hasButtonRole).toBeTruthy();
  });

  test('app buttons in launcher have accessible names', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const appButtons = page.locator('[role="menuitem"]');

    const count = await appButtons.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < Math.min(count, 3); i++) {
      const button = appButtons.nth(i);
      const name = await button.textContent();
      expect(name?.trim().length).toBeGreaterThan(0);
    }
  });

  test('windows have accessible names', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await notepadButton.click();

    const window = page.locator('[data-testid="window-notepad"]');
    await expect(window).toBeVisible({ timeout: 5000 });

    const titleElement = window.locator('.titleBar, [class*="titleBar"]').first();
    const title = await titleElement.textContent();
    expect(title?.trim().length).toBeGreaterThan(0);
  });

  test('window close button has accessible label', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await notepadButton.click();

    const window = page.locator('[data-testid="window-notepad"]');
    await expect(window).toBeVisible({ timeout: 5000 });

    const closeButton = window.locator('button[aria-label="Close"]');
    const hasLabel = await closeButton.getAttribute('aria-label');
    expect(hasLabel?.toLowerCase()).toContain('close');
  });

  test('notifications use appropriate ARIA role', async ({ page }) => {
    const notification = page.locator('[role="alert"], .mantine-Notification-root');
    const count = await notification.count();

    if (count > 0) {
      const role = await notification.first().getAttribute('role');
      const hasParentAlert = await notification
        .first()
        .evaluate(el => el.closest('[role="alert"]') !== null);
      expect(role === 'alert' || hasParentAlert).toBeTruthy();
    }
  });

  test('keyboard users can escape modals/dialogs', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();

    const menu = page.locator('[role="menu"][aria-label="App launcher"]');
    await expect(menu).toBeVisible({ timeout: 5000 });

    await page.keyboard.press('Escape');

    await expect(menu).not.toBeVisible({ timeout: 3000 });
    await expect(launcherButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('interactive elements have visible focus indicators', async ({ page }) => {
    const firstIcon = page.locator('[role="button"][aria-label]').first();
    await firstIcon.focus();

    const outline = await firstIcon.evaluate(el => {
      const style = window.getComputedStyle(el);
      return style.outline !== 'none' || style.boxShadow !== 'none';
    });

    expect(outline).toBeTruthy();
  });
});
