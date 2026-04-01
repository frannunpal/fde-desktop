import { test, expect } from '@playwright/test';

test.describe('SEO Meta Tags', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('has correct primary meta tags', async ({ page }) => {
    await expect(page).toHaveTitle('FDE Desktop - Web Desktop Environment');

    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute('content', /web-based desktop environment/);
  });

  test('has Open Graph tags', async ({ page }) => {
    const ogType = page.locator('meta[property="og:type"]');
    await expect(ogType).toHaveAttribute('content', 'website');

    const ogUrl = page.locator('meta[property="og:url"]');
    await expect(ogUrl).toHaveAttribute('content', 'https://frannunpal.github.io/');

    const ogTitle = page.locator('meta[property="og:title"]');
    await expect(ogTitle).toHaveAttribute('content', 'FDE Desktop - Web Desktop Environment');

    const ogImage = page.locator('meta[property="og:image"]');
    await expect(ogImage).toHaveAttribute('content', 'https://frannunpal.github.io/og-image.png');
  });

  test('has Twitter Card tags', async ({ page }) => {
    const twitterCard = page.locator('meta[name="twitter:card"]');
    await expect(twitterCard).toHaveAttribute('content', 'summary_large_image');

    const twitterTitle = page.locator('meta[name="twitter:title"]');
    await expect(twitterTitle).toHaveAttribute('content', 'FDE Desktop - Web Desktop Environment');
  });
});
