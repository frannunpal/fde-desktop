import { defineConfig, devices } from '@playwright/test';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  testDir: './tests',
  testIgnore: [],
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
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium-e2e',
      testMatch: '**/*.e2e.spec.ts',
      testDir: './tests/e2e',
      fullyParallel: true,
      workers: 4,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        colorScheme: 'light', // Force light mode for consistent tests
      },
    },
    {
      name: 'chromium-accessibility',
      testMatch: '**/*.a11y.spec.ts',
      testDir: './tests/accessibility',
      fullyParallel: true,
      workers: 4,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        colorScheme: 'light', // Force light mode for consistent tests
      },
    },
    {
      name: 'chromium-integration',
      testMatch: '**/*.integration.spec.ts',
      testDir: './tests/integration',
      fullyParallel: true,
      workers: 4,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        colorScheme: 'light', // Force light mode for consistent tests
      },
    },
    {
      name: 'chromium-visual',
      testMatch: '**/*.visual.spec.ts',
      testDir: './tests/visual',
      fullyParallel: true,
      workers: 2,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        colorScheme: 'light', // Force light mode for consistent visual snapshots
        launchOptions: {
          args: ['--font-render-hinting=none', '--disable-lcd-text'],
        },
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
      },
    },
    {
      name: 'chromium-visual-core',
      testMatch: '**/*.visual.spec.ts',
      testDir: './packages/core/tests/visual',
      fullyParallel: true,
      workers: 2,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        colorScheme: 'light',
        launchOptions: {
          args: ['--font-render-hinting=none', '--disable-lcd-text'],
        },
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
      },
    },
    {
      name: 'chromium-visual-cities',
      testMatch: '**/*.visual.spec.ts',
      testDir: './tests/visual/cities',
      fullyParallel: true,
      workers: 2,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        colorScheme: 'light',
        launchOptions: {
          args: ['--font-render-hinting=none', '--disable-lcd-text'],
        },
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
      },
    },
  ],

  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
