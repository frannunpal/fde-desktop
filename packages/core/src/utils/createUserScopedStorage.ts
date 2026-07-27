import { createJSONStorage } from 'zustand/middleware';
import { useUserStore } from '../stores/userStore';

/**
 * Creates a Zustand storage adapter that prefixes all keys with the current userId.
 * This provides multi-user isolation for localStorage without changing persist keys.
 *
 * When userId is 'default' or undefined, uses the original key (backwards compatible).
 */
export function createUserScopedStorage() {
  return createJSONStorage(() => ({
    getItem: (name: string) => {
      const key = getScopedKey(name);
      return localStorage.getItem(key);
    },
    setItem: (name: string, value: string) => {
      const key = getScopedKey(name);
      localStorage.setItem(key, value);
    },
    removeItem: (name: string) => {
      const key = getScopedKey(name);
      localStorage.removeItem(key);
    },
  }));
}

function getScopedKey(baseKey: string): string {
  try {
    const uid = useUserStore.getState().currentUser?.id;
    if (!uid || uid === 'default') return baseKey;
    return baseKey.replace('fde-desktop:', `fde-desktop:${uid}:`);
  } catch {
    return baseKey;
  }
}
