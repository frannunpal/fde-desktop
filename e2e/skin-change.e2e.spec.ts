import { test, expect } from '@playwright/test';
import { gotoDesktop, openSettingsAppearance, selectSkin, openFileManager } from './helpers/skin-helpers';

test.describe('Skin System', () => {
  test.beforeEach(async ({ page }) => {
    await gotoDesktop(page);
  });

  test('should change skin when selecting from settings', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'dracula');

    const draculaCard = page.locator('[data-testid="skin-card-dracula"]');
    await expect(draculaCard).toHaveAttribute('data-active', 'true');
  });

  test('should revert to default skin', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'nord');
    await selectSkin(page, 'default');

    const defaultCard = page.locator('[data-testid="skin-card-default"]');
    await expect(defaultCard).toHaveAttribute('data-active', 'true');

    const rootStyle = await page.$eval('html', el => el.style.cssText);
    expect(rootStyle).not.toContain('--mantine-radius');
  });

  test('should persist skin selection after reload', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'nord');

    await page.reload();
    await gotoDesktop(page);

    await openSettingsAppearance(page);

    const nordCard = page.locator('[data-testid="skin-card-nord"]');
    await expect(nordCard).toHaveAttribute('data-active', 'true');
  });
});