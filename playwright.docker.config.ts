import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'fs';
import { resolve } from 'path';

function loadEnvFlag(flag: string): boolean {
  try {
    const env = readFileSync(resolve(import.meta.dirname, '.env'), 'utf-8');
    return env.split('\n').some(line => line.trim() === `${flag}=true`);
  } catch {
    return false;
  }
}

const NO_DOCKER = process.env.NO_DOCKER === 'true' || loadEnvFlag('NO_DOCKER');

export default defineConfig({
  testDir: './tests/docker',

  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.05,
      threshold: 0.2,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
    },
  },

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 4,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Pre-populate a test user with auto-login so all tests skip the login screen
  addInitScript: () => {
    const key = 'fde-desktop:user-accounts';
    if (!localStorage.getItem(key)) {
      const testUser = {
        id: 'playwright-test',
        name: 'Playwright',
        isAdmin: true,
        rememberSession: true,
        autoLogin: true,
        createdAt: Date.now(),
      };
      localStorage.setItem(key, JSON.stringify({ version: 1, users: [testUser] }));
      localStorage.setItem('fde-desktop:current-user-id', 'playwright-test');
    }
  },

  projects: NO_DOCKER
    ? []
    : [
        // Grupo A: Tests independientes (pueden correr en paralelo total)
        {
          name: 'docker-parallel',
          testMatch:
            /(file-icons|file-management|file-seed|file-navigation|login|runtime|hmr|terminal\.visual|wallpaper)\.docker\.spec\.ts/,
          fullyParallel: true,
          workers: 4,
          use: {
            ...devices['Desktop Chrome'],
            viewport: { width: 1280, height: 720 },
          },
        },

        // Grupo B: Tests de clipboard y filesystem (serial dentro del archivo)
        {
          name: 'docker-filesystem',
          testMatch: /(file-clipboard|file-operations|uploader)\.docker\.spec\.ts/,
          fullyParallel: false,
          workers: 1,
          use: {
            ...devices['Desktop Chrome'],
            viewport: { width: 1280, height: 720 },
          },
        },

        // Grupo C: Tests de apps y servicios (serial dentro del archivo)
        {
          name: 'docker-services',
          testMatch: /(custom-apps|code-server)\.docker\.spec\.ts/,
          fullyParallel: false,
          workers: 1,
          use: {
            ...devices['Desktop Chrome'],
            viewport: { width: 1280, height: 720 },
          },
        },
      ],
});
