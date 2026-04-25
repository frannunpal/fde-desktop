import React from 'react';
import { MantineProvider, createTheme } from '@mantine/core';
import { ThemeProvider } from '../../components/Theme/ThemeProvider';

const testTheme = createTheme({});

export const TestProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <MantineProvider theme={testTheme}>
      <ThemeProvider>{children}</ThemeProvider>
    </MantineProvider>
  );
};
