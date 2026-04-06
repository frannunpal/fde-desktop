// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { isIdbUrl, getIdbKey, IDB_URL_PREFIX } from './IndexedDBBlobStore';

describe('IndexedDBBlobStore helpers', () => {
  describe('isIdbUrl', () => {
    it('returns true for idb:// URLs', () => {
      expect(isIdbUrl('idb://some-key')).toBe(true);
      expect(isIdbUrl('idb://abc123')).toBe(true);
      expect(isIdbUrl('idb://')).toBe(true);
    });

    it('returns false for non-idb URLs', () => {
      expect(isIdbUrl('https://example.com/file')).toBe(false);
      expect(isIdbUrl('blob:http://localhost/uuid')).toBe(false);
      expect(isIdbUrl('/path/to/file')).toBe(false);
      expect(isIdbUrl('')).toBe(false);
    });
  });

  describe('getIdbKey', () => {
    it('extracts key from idb:// URL', () => {
      expect(getIdbKey('idb://my-key')).toBe('my-key');
      expect(getIdbKey('idb://uuid-123-abc')).toBe('uuid-123-abc');
      expect(getIdbKey('idb://path/to/file')).toBe('path/to/file');
    });

    it('returns null for non-idb URLs', () => {
      expect(getIdbKey('https://example.com')).toBeNull();
      expect(getIdbKey('blob:http://localhost')).toBeNull();
      expect(getIdbKey('/relative/path')).toBeNull();
    });
  });

  describe('IDB_URL_PREFIX', () => {
    it('has correct value', () => {
      expect(IDB_URL_PREFIX).toBe('idb://');
    });
  });
});
