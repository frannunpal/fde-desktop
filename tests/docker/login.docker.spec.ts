import { test, expect } from '@playwright/test';

test.describe('User Login Flow', () => {
  test('shows login screen when no user is saved', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);

    // Should see the login screen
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

    // Open register form
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(500);

    // Fill form
    await page.getByPlaceholder('Tu nombre').fill('TestUser');
    await page.getByRole('button', { name: 'Crear usuario' }).click();

    // Should transition to desktop (no password, auto-login)
    await page.waitForTimeout(1000);
    // Desktop should be visible (taskbar, etc.)
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 5000 });
  });

  test('auto-login with saved user (rememberSession + autoLogin)', async ({ page }) => {
    // Pre-populate localStorage with a test user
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

    // Should skip login and go directly to desktop
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });

  test('shows login screen when rememberSession is false', async ({ page }) => {
    // Pre-populate localStorage with a user that has rememberSession=false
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

    // Should show login screen (user exists but rememberSession is false)
    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible();
  });

  test('shows login screen when autoLogin is false even with saved user', async ({ page }) => {
    // Pre-populate localStorage with a user that has rememberSession=true but autoLogin=false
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

    // Should show login screen (user saved but autoLogin is false)
    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible();
    // User should be in the list
    await expect(page.getByText('NoAuto')).toBeVisible();
  });
});
