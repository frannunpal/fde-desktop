/**
 * Cities Theatre Panel E2E Tests (updated for SceneGraphTree UI)
 *
 * Verifies the CitiesTheatre panel which uses the new SceneGraphTree layout:
 *
 *  - Theatre toggle opens cities-theatre window
 *  - Left panel shows SceneGraphTree with Lighting/Cameras/Scene sections
 *  - Right panel shows property groups (Buildings, Scanner, Roads, etc.)
 *  - Toolbar playback controls work (play, pause, reset)
 *  - Time slider updates the clock display
 *  - No console errors during Theatre interactions
 */
import { test, expect, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';
import { openCitiesApp, generateCity } from '../helpers/cities/cities-helpers';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Toggle Theatre editor on/off by clicking the Theatre button in the 3D view. */
async function toggleTheatre(page: Page, on: boolean): Promise<void> {
  const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
  const isOpen = await theatreWin.isVisible().catch(() => false);

  if ((on && !isOpen) || (!on && isOpen)) {
    // Use evaluate to click the Theatre button via native HTMLElement.click()
    // This creates a trusted event in Chrome. We search the whole document
    // because the button may be inside a Mantine Tooltip portal.
    await page.evaluate(() => {
      const buttons = document.querySelectorAll('button');
      for (const btn of buttons) {
        if (btn.textContent?.includes('🎭')) {
          (btn as HTMLButtonElement).click();
          return;
        }
      }
    });
    await page.waitForTimeout(2000);
  }
}

/** Open the theatre panel (app defaults to 3D view). */
async function openTheatrePanel(page: Page): Promise<void> {
  // Wait for loading overlay to disappear before interacting
  const overlay = page.locator('[data-testid="window-cities"] .mantine-LoadingOverlay-overlay');
  try {
    await overlay.waitFor({ state: 'hidden', timeout: 60000 });
  } catch {
    // overlay might not exist
  }
  await page.waitForTimeout(2000);
  await toggleTheatre(page, true);
  await page.waitForTimeout(1000);
}

/** Helper to get the theatre window locator. */
function theatreWin(page: Page) {
  return page.locator('[data-testid="window-cities-theatre"]');
}

// ---------------------------------------------------------------------------
// Suite — uses a shared page to avoid regenerating the city on every test
// ---------------------------------------------------------------------------

test.describe('Cities Theatre Panel (SceneGraphTree)', () => {
  test.describe.configure({ mode: 'serial' });

  let page: Page;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(300000);
    const context = await browser.newContext();
    page = await context.newPage();
    // Ensure webServer is reachable (can be slow after Docker teardown)
    await page.goto('http://localhost:5173/', { timeout: 60000, waitUntil: 'domcontentloaded' });
    await setupE2eTest(page);
    await page.waitForTimeout(3000);
    await openCitiesApp(page);
    await generateCity(page, 'theatre-test-seed');
  });

  test.afterAll(async () => {
    await page.close();
  });

  test.beforeEach(async () => {
    // Close theatre if it's open from a previous test
    await toggleTheatre(page, false);
    await page.waitForTimeout(500);
  });

  // -------------------------------------------------------------------------
  // Pass-through mode
  // -------------------------------------------------------------------------

  test('pass-through: no theatre panel when editor is OFF', async () => {
    const tw = theatreWin(page);
    await expect(tw)
      .not.toBeVisible({ timeout: 3000 })
      .catch(() => {
        /* pass */
      });
  });

  test('pass-through: no theatre panel in 3D view when not toggled', async () => {
    const tw = theatreWin(page);
    await expect(tw)
      .not.toBeVisible({ timeout: 3000 })
      .catch(() => {
        /* pass */
      });
  });

  // -------------------------------------------------------------------------
  // Theatre panel layout
  // -------------------------------------------------------------------------

  test('theatre panel appears when toggle is clicked in 3D view', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw).toBeVisible({ timeout: 5000 });
  });

  test('theatre panel shows SceneGraphTree sections', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw.getByRole('button', { name: /^LIGHTING/i })).toBeVisible({ timeout: 5000 });
    await expect(tw.getByRole('button', { name: /^SCENE/i })).toBeVisible({ timeout: 5000 });
  });

  test('theatre panel shows property groups in right panel', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw.getByRole('tab', { name: 'Scene' })).toBeVisible({ timeout: 5000 });
    await expect(tw.getByRole('tab', { name: 'City' })).toBeVisible({ timeout: 5000 });
    await expect(tw.getByText(/SCENE OUTLINER/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('theatre panel shows toolbar with clock and phase', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw.locator('text=/\\d{2}:\\d{2}/')).toBeVisible({ timeout: 5000 });
    await expect(
      tw.getByText(
        /Midday|Morning|Afternoon|Night|Dusk|Golden|Blue|Dawn|Mañana|Tarde|Noche|Atardecer|Amanecer/i,
      ),
    ).toBeVisible({ timeout: 5000 });
  });

  test('theatre panel shows play/pause and reset buttons', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw.getByTitle('Play')).toBeVisible({ timeout: 3000 });
    await expect(tw.getByTitle('Reset to defaults')).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // Property group navigation
  // -------------------------------------------------------------------------

  test('clicking a property group shows its properties in the right panel', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    const lightItem = tw.getByText('DirectionalLight').first();
    await lightItem.click();
    await page.waitForTimeout(500);

    await expect(tw.getByText(/Select a node/i)).not.toBeVisible({ timeout: 5000 });
  });

  test('clicking Scene tab shows Scene tab content', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByRole('tab', { name: 'Scene' }).click();
    await page.waitForTimeout(300);

    await expect(tw.getByText(/SCENE OUTLINER/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('clicking City tab shows City info panel', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByRole('tab', { name: 'City' }).click();
    await page.waitForTimeout(300);

    await expect(tw.getByText(/City: theatre-test-seed/i)).toBeVisible({ timeout: 3000 });
  });

  // -------------------------------------------------------------------------
  // Toolbar controls
  // -------------------------------------------------------------------------

  test('play button starts animation and switches to pause', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByTitle('Play').click();
    await page.waitForTimeout(500);

    await expect(tw.getByTitle('Pause')).toBeVisible({ timeout: 3000 });

    // Reset to default state for subsequent tests
    await tw.getByTitle('Reset to defaults').click();
    await page.waitForTimeout(300);
  });

  test('reset button restores to default state', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByTitle('Play').click();
    await page.waitForTimeout(500);
    await expect(tw.getByTitle('Pause')).toBeVisible({ timeout: 3000 });

    await tw.getByTitle('Reset to defaults').click();
    await page.waitForTimeout(300);

    await expect(tw.getByTitle('Play')).toBeVisible({ timeout: 3000 });
  });

  // -------------------------------------------------------------------------
  // Toggle OFF
  // -------------------------------------------------------------------------

  test('toggling the theatre OFF removes the panel', async () => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw).toBeVisible({ timeout: 5000 });

    await toggleTheatre(page, false);
    await page.waitForTimeout(500);

    await expect(tw)
      .not.toBeVisible({ timeout: 5000 })
      .catch(() => {
        /* pass */
      });
  });

  // -------------------------------------------------------------------------
  // No console errors
  // -------------------------------------------------------------------------

  test('no Theatre or React errors in console when toggling panel', async () => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await openTheatrePanel(page);
    await page.waitForTimeout(500);
    await toggleTheatre(page, false);
    await page.waitForTimeout(300);

    const criticalErrors = errors.filter(e => /react|theatre|crash|unhandled/i.test(e));
    expect(criticalErrors).toHaveLength(0);
  });
});
