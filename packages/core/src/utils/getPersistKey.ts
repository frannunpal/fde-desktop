import { useUserStore } from '../stores/userStore';

/**
 * Returns the appropriate localStorage key for a given store,
 * incorporating the current userId for multi-user isolation.
 * If userId is 'default' or undefined, returns the original key
 * for backwards compatibility.
 */
export function getPersistKey(baseKey: string): string {
  try {
    const uid = useUserStore.getState().currentUser?.id;
    if (!uid || uid === 'default') return baseKey;
    // Replace 'fde-desktop:' prefix with 'fde-desktop:{uid}:'
    return baseKey.replace('fde-desktop:', `fde-desktop:${uid}:`);
  } catch {
    return baseKey;
  }
}
