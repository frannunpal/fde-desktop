import type { Page } from '@playwright/test';
import { clearIndexedDB, waitForDesktopFiles, waitForFileSystem } from './fs-helpers';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';

export {
  clearIndexedDB,
  waitForDesktopFiles,
  waitForFileSystem,
  waitForContextMenu,
  waitForFilesAppFolders,
  waitForDosBundle,
} from './fs-helpers';
export { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';

/**
 * Clears all browser caches that might persist between test sessions.
 * This includes Service Workers, Cache API, IndexedDB, localStorage, and sessionStorage.
 * Crucial when running tests after Docker tests, which set __FDE_IN_DOCKER__ = true
 * and cache it in the Service Worker.
 */
export async function clearBrowserCache(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Clear Service Workers
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
        }
      }
    } catch {
      // Service Worker access may be restricted in some contexts
    }

    // Clear Cache API
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) {
          await caches.delete(name);
        }
      }
    } catch {
      // Cache API access may be restricted in some contexts
    }

    // Clear IndexedDB
    try {
      if ('indexedDB' in window) {
        const dbs = await indexedDB.databases();
        for (const db of dbs) {
          if (db.name) {
            indexedDB.deleteDatabase(db.name);
          }
        }
      }
    } catch {
      // IndexedDB access may be restricted in some contexts (e.g., Playwright)
    }

    // Clear localStorage
    try {
      localStorage.clear();
    } catch {
      // localStorage access may be restricted
    }

    // Clear sessionStorage
    try {
      sessionStorage.clear();
    } catch {
      // sessionStorage access may be restricted
    }
  });
}

export async function waitForClipboardContent(page: Page, timeout = 5000): Promise<void> {
  await page.waitForFunction(
    () => {
      const state = (
        window as unknown as { __DESKTOP_STATE__?: { clipboard?: { content: unknown[] } } }
      ).__DESKTOP_STATE__;
      return state?.clipboard?.content && state.clipboard.content.length > 0;
    },
    { timeout },
  );
}

export async function waitForClipboardEmpty(page: Page, timeout = 5000): Promise<void> {
  await page.waitForFunction(
    () => {
      const state = (
        window as unknown as { __DESKTOP_STATE__?: { clipboard?: { content: unknown[] } } }
      ).__DESKTOP_STATE__;
      return state?.clipboard?.content?.length === 0;
    },
    { timeout },
  );
}

/**
 * Creates a default test user when the UserLoginScreen is shown.
 *
 * clearBrowserCache() wipes localStorage, removing all user accounts. On reload
 * the app shows UserLoginScreen instead of the desktop. This helper creates a
 * password-less user so the app auto-logs in and the filesystem initializes.
 *
 * If the login screen is NOT showing (e.g. user already exists), this is a no-op.
 */
export async function ensureTestUser(page: Page): Promise<void> {
  const createButton = page.getByText('Crear primer usuario');
  // Wait up to 5s for the login screen to render. If it doesn't appear,
  // the user already exists (session was restored) and the desktop loaded.
  try {
    await createButton.waitFor({ state: 'visible', timeout: 5000 });
  } catch {
    return;
  }

  await createButton.click();
  await page.getByPlaceholder('Tu nombre').fill('E2E Tester');
  await page.getByRole('button', { name: 'Crear usuario' }).click();
}

export async function setupE2eTest(
  page: Page,
  options?: { waitForFiles?: boolean },
): Promise<void> {
  // Clear browser cache to remove any __FDE_IN_DOCKER__ flag from previous sessions
  await clearBrowserCache(page);

  // Navigate to the app first (required for IndexedDB access)
  await page.goto('/');

  // Clear IndexedDB to ensure fresh filesystem state
  await clearIndexedDB(page);

  // Reload to get clean state
  await page.reload();
  await page.waitForLoadState('networkidle');

  // The login screen shows when no users exist (localStorage was cleared).
  // Create a default test user so the desktop and filesystem initialize.
  await ensureTestUser(page);

  await waitForFileSystem(page);
  await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
  await closeDefaultWelcomeWindow(page);

  if (options?.waitForFiles) {
    await waitForDesktopFiles(page);
  }
}
