import { test, expect } from '@playwright/test';

test.describe('Robots.txt (Docker)', () => {
  test('robots.txt exists and allows crawling', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.ok()).toBeTruthy();

    const text = await response.text();
    expect(text).toContain('User-agent: *');
    expect(text).toContain('Allow: /');
  });

  test('robots.txt has sitemap reference', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.ok()).toBeTruthy();

    const text = await response.text();
    expect(text).toContain('Sitemap: https://frannunpal.github.io/sitemap.xml');
  });
});
