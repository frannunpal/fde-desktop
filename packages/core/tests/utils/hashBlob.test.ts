import { describe, it, expect } from 'vitest';
import { hashBlob } from '../../src/utils/hashBlob';

describe('hashBlob', () => {
  it('returns consistent SHA-256 hash for same content', async () => {
    const blob1 = new Blob(['hello world']);
    const blob2 = new Blob(['hello world']);

    const hash1 = await hashBlob(blob1);
    const hash2 = await hashBlob(blob2);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64); // SHA-256 produces 64 hex characters
  });

  it('returns different hashes for different content', async () => {
    const blob1 = new Blob(['hello']);
    const blob2 = new Blob(['world']);

    const hash1 = await hashBlob(blob1);
    const hash2 = await hashBlob(blob2);

    expect(hash1).not.toBe(hash2);
  });

  it('produces correct SHA-256 hash for known input', async () => {
    const blob = new Blob(['hello world']);
    const hash = await hashBlob(blob);

    // SHA-256 of "hello world" (without newline)
    expect(hash).toBe('b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9');
  });

  it('handles empty blob', async () => {
    const blob = new Blob([]);
    const hash = await hashBlob(blob);

    expect(hash).toHaveLength(64);
    // SHA-256 of empty string
    expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('handles binary data', async () => {
    const uint8 = new Uint8Array([0, 255, 128, 64, 32, 16, 8, 4, 2, 1]);
    const blob = new Blob([uint8]);
    const hash = await hashBlob(blob);

    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });
});
