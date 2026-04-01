import { useMemo } from 'react';
import type { FdeDesktopAPI } from '@/Shared/Types/FdeApi';
import { getFdeApi, isFdeApiInitialized } from '@/Infrastructure/Adapters/FdeApiAdapter';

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
