import { describe, it, expect } from 'vitest';

describe('jsdom', () => {
  it('has window', () => {
    expect(typeof window).toBe('object');
  });
});
