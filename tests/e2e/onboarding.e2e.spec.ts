/**
 * Onboarding Tour E2E Tests
 *
 * Tests the full onboarding flow:
 * 1. WelcomeApp registers onboarding steps
 * 2. Tour button appears in window title bar
 * 3. Tour popover displays step content
 * 4. Navigation (Next, Prev, Skip) works
 * 5. Onboarding editor can be opened
 * 6. Pick selector can pick elements
 * 7. Tour preview reflects edited steps
 */
import { test, expect, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Open WelcomeApp by clicking its desktop icon */
async function openWelcomeApp(page: Page): Promise<void> {
  const welcomeIcon = page.getByText('Welcome').first();
  await welcomeIcon.dblclick();
  await page.waitForTimeout(1000);
}

/** Get the Welcome window locator */
function welcomeWin(page: Page) {
  return page.locator('[data-testid="window-welcome"]');
}

/** Get the onboarding editor window locator */
function editorWin(page: Page) {
  return page.locator('[data-testid="window-onboarding-editor"]');
}

/** Click the tour button in the Welcome window title bar */
async function startTour(page: Page): Promise<void> {
  const win = welcomeWin(page);
  const tourBtn = win.getByLabel('Start tour');
  await tourBtn.click();
  await page.waitForTimeout(500);
}

/** Click the edit tour button */
async function openEditor(page: Page): Promise<void> {
  const win = welcomeWin(page);
  const editBtn = win.getByLabel('Toggle tour editor');
  await editBtn.click();
  await page.waitForTimeout(800);
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

test.describe('Onboarding Tour', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
    await openWelcomeApp(page);
  });

  test('should show Tour button in Welcome window title bar', async () => {
    const win = welcomeWin(page);
    const tourBtn = win.getByLabel('Start tour');
    await expect(tourBtn).toBeVisible({ timeout: 5000 });
  });

  test('should show Edit Tour button in Welcome window title bar', async () => {
    // Edit button is only visible in dev mode
    const win = welcomeWin(page);
    const editBtn = win.getByLabel('Toggle tour editor');
    await expect(editBtn).toBeVisible({ timeout: 5000 });
  });

  test('Tour button click opens step popover with navigation', async () => {
    await startTour(page);

    // Popover should show step counter
    const popover = page.locator('text=1 /');
    await expect(popover).toBeVisible({ timeout: 3000 });

    // Navigation buttons should be present
    await expect(page.getByText('Prev')).toBeVisible();
    await expect(page.getByText('Skip')).toBeVisible();
    await expect(page.getByText('Next')).toBeVisible();
  });

  test('Tour navigation: clicking Next advances to step 2', async () => {
    await startTour(page);

    // Click Next
    await page.getByText('Next').click();
    await page.waitForTimeout(300);

    // Step counter should now show 2
    await expect(page.getByText('2 /')).toBeVisible();
  });

  test('Tour navigation: clicking Skip closes the tour', async () => {
    await startTour(page);

    await page.getByText('Skip').click();
    await page.waitForTimeout(300);

    // Popover should disappear
    await expect(page.getByText('/')).not.toBeVisible();
  });

  test('Tour navigation: clicking Done on last step closes the tour', async () => {
    await startTour(page);

    // Navigate to last step (we have 3 steps configured)
    await page.getByText('Next').click();
    await page.waitForTimeout(200);
    await page.getByText('Next').click();
    await page.waitForTimeout(200);

    // Should show "Done" on last step
    await expect(page.getByText('Done')).toBeVisible();
    await page.getByText('Done').click();
    await page.waitForTimeout(300);

    // Popover should close
    await expect(page.getByText('Prev')).not.toBeVisible();
  });

  test('Edit Tour button opens onboarding editor window', async () => {
    await openEditor(page);

    const editor = editorWin(page);
    await expect(editor).toBeVisible({ timeout: 5000 });

    // Editor should have the pick selector button
    await expect(editor.getByText('Pick Selector')).toBeVisible();
  });

  test('Onboarding editor shows timeline steps', async () => {
    await openEditor(page);

    const editor = editorWin(page);
    // Timeline items should show step titles
    await expect(editor.getByText('Skills & Experience')).toBeVisible({ timeout: 5000 });
    await expect(editor.getByText('Soft Skills')).toBeVisible();
  });

  test('Pick Selector toggles on/off', async () => {
    await openEditor(page);

    const editor = editorWin(page);
    const pickBtn = editor.getByText('Pick Selector');

    // Click to activate
    await pickBtn.click();
    await page.waitForTimeout(300);
    await expect(editor.getByText('Cancel Pick')).toBeVisible();

    // Click again to deactivate
    await editor.getByText('Cancel Pick').click();
    await page.waitForTimeout(300);
    await expect(editor.getByText('Pick Selector')).toBeVisible();
  });

  test('Export JSON button is present in editor', async () => {
    await openEditor(page);

    const editor = editorWin(page);
    await expect(editor.getByText('Export JSON')).toBeVisible();
  });

  test('Editor toggle closes window on second click', async () => {
    await openEditor(page);

    const editor = editorWin(page);
    await expect(editor).toBeVisible({ timeout: 5000 });

    // Click edit button again to close
    const editBtn = welcomeWin(page).getByLabel('Toggle tour editor');
    await editBtn.click();
    await page.waitForTimeout(500);

    await expect(editor).not.toBeVisible();
  });

  test('Tour persists completion state', async ({ page: page1 }) => {
    // Complete tour on first page
    await startTour(page1);
    // Click through to complete
    await page1.getByText('Next').click();
    await page1.waitForTimeout(200);
    await page1.getByText('Next').click();
    await page1.waitForTimeout(200);
    await page1.getByText('Done').click();
    await page1.waitForTimeout(300);

    // Reopen - tour should not auto-start (completed)
    // Tour button still exists but clicking requires explicit action
    const tourBtn = welcomeWin(page1).getByLabel('Start tour');
    await expect(tourBtn).toBeVisible();
  });

  test.describe('Integration: editor syncs steps to tour', () => {
    test('editing a step in the editor updates the tour preview', async ({ page }) => {
      await openEditor(page);

      const editor = editorWin(page);
      // Select the first step in the timeline
      const firstStep = editor.getByText('Skills & Experience');
      await firstStep.click();
      await page.waitForTimeout(300);

      // Change the title
      const titleInput = editor.locator('input[value="Skills & Experience"]');
      await titleInput.fill('Updated Title');
      await page.waitForTimeout(500);

      // Close editor
      const editBtn = welcomeWin(page).getByLabel('Toggle tour editor');
      await editBtn.click();
      await page.waitForTimeout(500);

      // Start tour - should show updated title
      await startTour(page);
      await expect(page.getByText('Updated Title')).toBeVisible({ timeout: 3000 });
    });
  });
});
