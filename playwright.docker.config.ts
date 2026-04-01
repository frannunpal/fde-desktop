import { defineConfig, devices } from '@playwright/test';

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

  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // Grupo A: Tests independientes (pueden correr en paralelo total)
    {
      name: 'docker-parallel',
      testMatch:
        /(file-icons|file-management|file-seed|file-navigation|runtime|hmr|terminal\.visual)\.docker\.spec\.ts/,
      timeout: 60000,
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
      timeout: 120000,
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
      timeout: 120000,
      fullyParallel: false,
      workers: 1,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
  ],
});
