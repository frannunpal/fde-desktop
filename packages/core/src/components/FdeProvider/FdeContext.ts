import { createContext } from 'react';
import type { IFileSystem } from '../../interfaces/IFileSystem';
import type { FdeTheme, ThemeMode } from '../../interfaces/IThemeProvider';

export interface FdeContextValue {
  fs: IFileSystem | null;
  isReady: boolean;
  error: Error | null;
  theme: FdeTheme;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

export const FdeContext = createContext<FdeContextValue | undefined>(undefined);
