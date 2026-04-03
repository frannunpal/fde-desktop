import { useContext } from 'react';
import { ThemeContext } from './ThemeContext';
import type { FdeTheme, IThemeProvider } from '../../interfaces/IThemeProvider';

export function useTheme(): FdeTheme {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context.getTheme();
}

export function useThemeContext(): IThemeProvider {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return context;
}
