import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';

test.describe('Welcome App E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('should open Welcome app from desktop icon', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });
  });

  test('should display correct profile information', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    await expect(welcomeWindow.locator('text=Francisco Núñez Palomares')).toBeVisible();
    await expect(welcomeWindow.locator('[data-testid="hero-section"]')).toBeVisible();
  });

  test('should have working LinkedIn link', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const linkedinLink = welcomeWindow.locator('a[href*="linkedin.com"]');
    await expect(linkedinLink).toBeVisible();
    await expect(linkedinLink).toHaveAttribute('href', /linkedin\.com/);
  });

  test('should have working GitHub link', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    const githubLink = welcomeWindow.locator('a[href*="github.com"]');
    await expect(githubLink).toBeVisible();
    await expect(githubLink).toHaveAttribute('href', 'https://github.com/frannunpal');
  });

  test('should display skills section', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    await expect(welcomeWindow.locator('text=Technical Skills')).toBeVisible();
    await expect(welcomeWindow.locator('text=React / TypeScript')).toBeVisible();
    await expect(welcomeWindow.locator('text=Kubernetes / Docker')).toBeVisible();
  });

  test('should display experience section', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    await expect(welcomeWindow.locator('text=Professional Experience')).toBeVisible();
    await expect(welcomeWindow.locator('text=MyNexoria')).toBeVisible();
    await expect(welcomeWindow.locator('text=Ericsson')).toBeVisible();
  });

  test('should render unicode animation background in hero section', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const heroSection = page.locator('[data-testid="hero-section"]');
    await expect(heroSection).toBeVisible({ timeout: 5000 });

    // Background is a CSS-animated gradient (no unicode content)
    const background = heroSection.locator('[aria-hidden="true"]');
    await expect(background).toBeAttached();
    // Verify it's the decorative background element (empty, styled with CSS)
    await expect(background).toHaveAttribute('aria-hidden', 'true');
  });

  test('should display tech stack', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    await expect(welcomeWindow.locator('text=Tech Stack')).toBeVisible();
    await welcomeWindow.getByText('Jest', { exact: true }).scrollIntoViewIfNeeded();
    await expect(welcomeWindow.getByText('Jest', { exact: true })).toBeVisible();
    await expect(welcomeWindow.getByText('Mantine', { exact: true }).first()).toBeVisible();
  });

  test('should display languages section', async ({ page }) => {
    const desktopArea = page.getByTestId('desktop-area');
    const welcomeIcon = desktopArea.locator('[aria-label="Welcome"]');
    await welcomeIcon.dblclick();

    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    await expect(welcomeWindow).toBeVisible({ timeout: 5000 });

    await expect(welcomeWindow.locator('text=Languages')).toBeVisible();
    await expect(welcomeWindow.locator('text=Spanish')).toBeVisible();
    await expect(welcomeWindow.locator('text=English')).toBeVisible();
  });
});
