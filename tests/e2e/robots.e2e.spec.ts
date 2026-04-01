import { test, expect } from '@playwright/test';

test.describe('Robots.txt', () => {
  test('robots.txt exists and allows crawling', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.ok()).toBeTruthy();

    const text = await response.text();
    expect(text).toContain('User-agent: *');
    expect(text).toContain('Allow: /');
    expect(text).toContain('Sitemap: https://frannunpal.github.io/sitemap.xml');
  });
});
