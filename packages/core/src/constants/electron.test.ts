import { describe, it, expect } from 'vitest';
import { GITHUB_RELEASES_REPO, GITHUB_LATEST_RELEASE_URL } from './electron';

describe('electron constants', () => {
  it('should have the correct repo', () => {
    expect(GITHUB_RELEASES_REPO).toBe('frannunpal/frannunpal.github.io');
  });

  it('should have a well-formed GitHub API URL', () => {
    expect(GITHUB_LATEST_RELEASE_URL).toBe(
      'https://api.github.com/repos/frannunpal/frannunpal.github.io/releases/latest',
    );
  });
});
