import { test, expect } from '@playwright/test';

test.describe('Sitemap (Docker)', () => {
  test('sitemap.xml exists and is valid', async ({ request }) => {
    const response = await request.get('/sitemap.xml');

    // Skip if sitemap doesn't exist (Docker doesn't run prerender by default)
    if (!response.ok()) {
      test.skip(true, 'sitemap.xml not generated in Docker - use build:prod for production');
      return;
    }

    const text = await response.text();
    expect(text).toContain('<?xml version="1.0"');
    expect(text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(text).toContain('<loc>https://frannunpal.github.io/</loc>');
  });

  test('sitemap.xml has correct lastmod date format', async ({ request }) => {
    const response = await request.get('/sitemap.xml');

    // Skip if sitemap doesn't exist
    if (!response.ok()) {
      test.skip(true, 'sitemap.xml not generated in Docker - use build:prod for production');
      return;
    }

    const text = await response.text();
    const dateMatch = text.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/);
    expect(dateMatch).toBeTruthy();
  });
});
