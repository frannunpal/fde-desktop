import type { Page } from '@playwright/test';

export async function clickDesktopContextMenu(page: Page): Promise<void> {
  const desktop = page.locator('[data-testid="desktop-area"]');
  await desktop.waitFor({ state: 'visible', timeout: 5000 });
  const desktopBounds = await desktop.boundingBox();
  if (desktopBounds) {
    await page.mouse.click(
      desktopBounds.x + desktopBounds.width / 2,
      desktopBounds.y + desktopBounds.height / 2,
      { button: 'right' },
    );
  }
}

export async function openDesktopContextMenu(page: Page): Promise<void> {
  await clickDesktopContextMenu(page);
  await page.locator('[role="menu"]').waitFor({ state: 'visible', timeout: 10000 });
}
