/**
 * Mock for @theatre/r3f — used in Vitest to avoid WebGL/Canvas dependencies.
 */

import type { FC, ReactNode } from 'react';

export const SheetProvider: FC<{ sheet: unknown; children: ReactNode }> = ({ children }) =>
  children as React.ReactElement;

export { default } from './theatre-r3f-dist/extension';
