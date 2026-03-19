import { test, expect } from '@playwright/test';

test.describe('Docker: File Management Persistence', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('create file persists after page reload', async ({ page }) => {
    const response = await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/test-create.txt', content: 'Created in Docker' },
    });
    expect(response.ok()).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');

    const readResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=read&path=/test-create.txt',
    );
    expect(readResponse.ok()).toBe(true);
    const data = await readResponse.json();
    expect(data.content).toBe('Created in Docker');

    // Cleanup
    await page.request.delete('http://localhost:5173/api/fs?path=/test-create.txt');
  });

  test('create folder persists after page reload', async ({ page }) => {
    const response = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/test-folder' },
    });
    expect(response.ok()).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');

    const listResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=readdir&path=/',
    );
    expect(listResponse.ok()).toBe(true);
    const data = await listResponse.json();
    expect(data.some((item: { name: string }) => item.name === 'test-folder')).toBe(true);

    // Cleanup
    await page.request.delete('http://localhost:5173/api/fs?path=/test-folder');
  });

  test('delete file persists after page reload', async ({ page }) => {
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/to-delete.txt', content: 'Delete me' },
    });

    await page.reload();
    await page.waitForLoadState('networkidle');

    const deleteResponse = await page.request.delete(
      'http://localhost:5173/api/fs?path=/to-delete.txt',
    );
    expect(deleteResponse.ok()).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');

    const readResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=read&path=/to-delete.txt',
    );
    expect(readResponse.status()).toBe(404);
  });

  test('nested file creation persists', async ({ page }) => {
    // Create folder first
    await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/test-nested' },
    });

    // Create file in folder
    const response = await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/test-nested/nested-file.txt', content: 'Nested content' },
    });
    expect(response.ok()).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');

    const readResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=read&path=/test-nested/nested-file.txt',
    );
    expect(readResponse.ok()).toBe(true);
    const data = await readResponse.json();
    expect(data.content).toBe('Nested content');

    // Cleanup
    await page.request.delete('http://localhost:5173/api/fs?path=/test-nested');
  });

  test('file overwrite persists', async ({ page }) => {
    // Create initial file
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/overwrite-test.txt', content: 'Original content' },
    });

    // Overwrite file
    await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: '/overwrite-test.txt', content: 'New content' },
    });

    await page.reload();
    await page.waitForLoadState('networkidle');

    const readResponse = await page.request.get(
      'http://localhost:5173/api/fs?action=read&path=/overwrite-test.txt',
    );
    expect(readResponse.ok()).toBe(true);
    const data = await readResponse.json();
    expect(data.content).toBe('New content');

    // Cleanup
    await page.request.delete('http://localhost:5173/api/fs?path=/overwrite-test.txt');
  });
});
