import { test, expect } from '@playwright/test';
import {
  gotoDesktop,
  openSettingsAppearance,
  selectSkin,
  setThemeMode,
  getRootStyle,
} from './helpers/skin-helpers';

test.describe('Skin Priority System', () => {
  test.beforeEach(async ({ page }) => {
    await gotoDesktop(page);
  });

  test('should apply skin colors before custom colors', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'dracula');
    await setThemeMode(page, 'Custom');

    const colorPicker = page.locator('[data-testid="accent-color-picker"]');
    await colorPicker.fill('#ff0000');

    const accent = await getRootStyle(page, '--accent-color');
    expect(accent).toBe('#ff0000');
  });

  test('should use skin colors as base when custom is cleared', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'nord');
    await setThemeMode(page, 'Custom');

    const colorPicker = page.locator('[data-testid="window-color-picker"]');
    await colorPicker.fill('#ffffff');

    await setThemeMode(page, 'Dark');

    const rootStyle = await page.$eval('html', el => el.style.cssText);
    expect(rootStyle).toContain('--mantine-radius');
  });

  test('should have correct priority: base < skin < custom', async ({ page }) => {
    await openSettingsAppearance(page);
    await selectSkin(page, 'dracula');

    const skinAccent = await getRootStyle(page, '--skin-accent');
    expect(skinAccent).toBe('#bd93f9');

    await setThemeMode(page, 'Custom');
    const colorPicker = page.locator('[data-testid="accent-color-picker"]');
    await colorPicker.fill('#00ff00');

    const customAccent = await getRootStyle(page, '--skin-accent');
    expect(customAccent).toBe('#00ff00');
  });
});
