import { test, expect, type Page } from '@playwright/test';

/**
 * Docker tests for multi-user login flow.
 * All tests in this file need multiUserEnvironment: true to show the login screen.
 */

async function enableMultiUser(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const settings = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
    if (!settings.state) settings.state = {};
    settings.state.multiUserEnvironment = true;
    localStorage.setItem('fde-desktop:settings', JSON.stringify(settings));
    localStorage.removeItem('fde-desktop:user-accounts');
    localStorage.removeItem('fde-desktop:current-user-id');
  });
}

test.describe('User Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    await enableMultiUser(page);
  });

  test('shows login screen when no user is saved', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);

    await expect(page.getByText('FDE')).toBeVisible();
    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible();
  });

  test('shows empty state when no users exist', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);

    await expect(page.getByText('No hay usuarios todavía')).toBeVisible();
    await expect(page.getByText('Crear primer usuario')).toBeVisible();
  });

  test('can open register form from empty state', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);

    await page.getByText('Crear primer usuario').click();
    await expect(page.getByText('CREAR NUEVO USUARIO')).toBeVisible();
  });

  test('can register a new user', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);

    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(500);

    await page.getByPlaceholder('Tu nombre').fill('TestUser');
    await page.getByRole('button', { name: 'Crear usuario' }).click();

    await page.waitForTimeout(1000);
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 5000 });
  });

  test('auto-login with saved user (rememberSession + autoLogin)', async ({ page }) => {
    await page.addInitScript(() => {
      const testUser = {
        id: 'test-auto',
        name: 'AutoUser',
        isAdmin: true,
        rememberSession: true,
        autoLogin: true,
        createdAt: Date.now(),
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [testUser] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'test-auto');
    });

    await page.goto('/');
    await page.waitForTimeout(1000);

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });

  test('shows login screen when rememberSession is false', async ({ page }) => {
    await page.addInitScript(() => {
      const testUser = {
        id: 'test-noremember',
        name: 'NoRemember',
        isAdmin: true,
        rememberSession: false,
        autoLogin: false,
        createdAt: Date.now(),
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [testUser] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'test-noremember');
    });

    await page.goto('/');
    await page.waitForTimeout(1000);

    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible();
  });

  test('shows login screen when autoLogin is false even with saved user', async ({ page }) => {
    await page.addInitScript(() => {
      const testUser = {
        id: 'test-noauto',
        name: 'NoAuto',
        isAdmin: true,
        rememberSession: true,
        autoLogin: false,
        createdAt: Date.now(),
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [testUser] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'test-noauto');
    });

    await page.goto('/');
    await page.waitForTimeout(1000);

    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible();
    await expect(page.getByText('NoAuto')).toBeVisible();
  });
});
