import { defineConfig, devices } from '@playwright/test';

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
  reporter: [['html', { open: 'on-failure' }], ['list']],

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
      },
    },
    {
      name: 'chromium-visual',
      testMatch: '**/*.visual.spec.ts',
      testDir: './tests/visual',
      fullyParallel: true,
      workers: 4,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        launchOptions: {
          args: ['--font-render-hinting=none', '--disable-lcd-text'],
        },
      },
    },
    {
      name: 'chromium-docker',
      testMatch: '**/*.docker.spec.ts',
      testDir: './tests/docker',
      timeout: 120000,
      fullyParallel: true,
      workers: 4,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
  ],

  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
