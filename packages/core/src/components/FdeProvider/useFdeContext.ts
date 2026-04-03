import { useContext } from 'react';
import { FdeContext } from './FdeContext';
import type { FdeContextValue } from './FdeContext';

export function useFdeContext(): FdeContextValue {
  const context = useContext(FdeContext);
  if (!context) {
    throw new Error('useFdeContext must be used within an FdeProvider');
  }
  return context;
}
