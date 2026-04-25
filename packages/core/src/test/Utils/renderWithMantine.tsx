import type { ReactNode } from 'react';
import { MantineProvider, createTheme } from '@mantine/core';
import { ThemeProvider } from '../../components/Theme/ThemeProvider';

const theme = createTheme({});

export const renderWithMantine = ({ children }: { children: ReactNode }) => (
  <MantineProvider theme={theme}>
    <ThemeProvider>{children}</ThemeProvider>
  </MantineProvider>
);
