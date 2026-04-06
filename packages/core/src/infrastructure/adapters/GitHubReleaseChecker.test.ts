// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchLatestRelease } from './GitHubReleaseChecker';

describe('fetchLatestRelease', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should return parsed release data on success', async () => {
    // Arrange
    const mockRelease = {
      tag_name: 'v0.1.4',
      html_url: 'https://github.com/frannunpal/frannunpal.github.io/releases/tag/v0.1.4',
      assets: [{ name: 'app.zip', browser_download_url: 'https://example.com/app.zip' }],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(mockRelease) })),
    );

    // Act
    const result = await fetchLatestRelease();

    // Assert
    expect(result.tag_name).toBe('v0.1.4');
    expect(result.html_url).toContain('github.com');
  });

  it('should throw on non-ok response', async () => {
    // Arrange
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: false, status: 403 })),
    );

    // Act & Assert
    await expect(fetchLatestRelease()).rejects.toThrow('GitHub API error: 403');
  });
});
