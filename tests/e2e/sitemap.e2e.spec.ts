import { test, expect } from '@playwright/test';

test.describe('Sitemap', () => {
  test('sitemap.xml exists and is valid', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.ok()).toBeTruthy();

    const text = await response.text();
    expect(text).toContain('<?xml version="1.0"');
    expect(text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(text).toContain('<loc>https://frannunpal.github.io/</loc>');
  });
});
