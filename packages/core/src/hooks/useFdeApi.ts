import { useMemo } from 'react';
import type { FdeDesktopAPI } from '../types';
import { getFdeApi, isFdeApiInitialized } from '../infrastructure/adapters/FdeApiAdapter';

export function useFdeApi(): FdeDesktopAPI | null {
  return useMemo(() => {
    if (!isFdeApiInitialized()) {
      console.warn('[useFdeApi] API not initialized. Make sure initializeFdeApi() is called.');
      return null;
    }
    return getFdeApi();
  }, []);
}

export default useFdeApi;
