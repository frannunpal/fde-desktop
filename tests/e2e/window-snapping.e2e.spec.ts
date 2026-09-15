import { test, expect, type Locator, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

async function openFiles(page: Page): Promise<Locator> {
  await page.locator('[role="button"][aria-label*="Files" i]').first().dblclick();
  const win = page.locator('[data-testid="window-files"]');
  await expect(win).toBeVisible({ timeout: 10000 });
  return win;
}

/**
 * Snap zones are measured against the desktop viewport the app keeps
 * (`viewportWidth` = ResizeObserver width of the desktop root). That root is the
 * element carrying `data-testid="desktop-area"`.
 */
async function desktopWidth(page: Page): Promise<number> {
  return await page.evaluate(() => {
    const root = document.querySelector('[data-testid="desktop-area"]');
    return root?.getBoundingClientRect().width ?? window.innerWidth;
  });
}

async function dragWindowTo(page: Page, win: Locator, targetX: number): Promise<void> {
  const handle = win.locator('[class*="_dragHandle_"]').first();
  const box = await handle.boundingBox();
  if (!box) throw new Error('drag handle not found');

  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + (targetX > cx ? 80 : -80), cy, { steps: 8 });
  await page.mouse.move(targetX, cy, { steps: 25 });
  // Let the snap-zone detection settle on the final pointer position before release.
  await page.waitForTimeout(150);
  await page.mouse.up();
}

/**
 * Windows animate in with framer-motion, so a `boundingBox()` read right after
 * the drag can still observe the pre-snap geometry. Poll until the window has
 * settled into the snapped position.
 */
async function expectSnapped(page: Page, win: Locator, expectedX: number, expectedWidth: number) {
  await expect
    .poll(
      async () => {
        const box = await win.boundingBox();
        if (!box) return false;
        return Math.abs(box.x - expectedX) < 12 && Math.abs(box.width - expectedWidth) < 12;
      },
      { timeout: 10000, message: 'window did not settle into the snap geometry' },
    )
    .toBe(true);
}

test.describe('Window snapping — aero snap (F2.1)', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('dragging a window to the left edge snaps it to the left half', async ({ page }) => {
    const win = await openFiles(page);
    const half = Math.round((await desktopWidth(page)) / 2);

    await dragWindowTo(page, win, 2);
    await expectSnapped(page, win, 0, half);
  });

  test('dragging a window to the right edge snaps it to the right half', async ({ page }) => {
    const win = await openFiles(page);
    const width = await desktopWidth(page);
    const half = Math.round(width / 2);

    await dragWindowTo(page, win, width - 3);
    await expectSnapped(page, win, half, half);
  });
});
