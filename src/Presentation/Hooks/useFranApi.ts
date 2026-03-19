import { useMemo } from 'react';
import type { FranDesktopAPI } from '@/Shared/Types/FranApi';
import { getFranApi, isFranApiInitialized } from '@/Infrastructure/Adapters/FranApiAdapter';

export function useFranApi(): FranDesktopAPI | null {
  return useMemo(() => {
    if (!isFranApiInitialized()) {
      console.warn('[useFranApi] API not initialized. Make sure initializeFranApi() is called.');
      return null;
    }
    return getFranApi();
  }, []);
}

export default useFranApi;
