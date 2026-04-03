import { createContext } from 'react';
import type { IThemeProvider } from '../../interfaces/IThemeProvider';

export const ThemeContext = createContext<IThemeProvider | undefined>(undefined);
