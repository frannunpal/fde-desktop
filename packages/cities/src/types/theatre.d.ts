/**
 * Ambient type declarations for @theatre/core, @theatre/r3f, @theatre/studio (v0.7.x)
 *
 * These stubs satisfy TypeScript when the packages are installed as dev deps
 * without pre-built dist/ type declarations (common in monorepo setups).
 */

declare module '@theatre/core' {
  export interface IProject {
    sheet(name: string): ISheet;
  }

  export interface ISheet {
    object(name: string, defaults: Record<string, unknown>): ISheetObject;
  }

  export interface ISheetObject {
    /** Synchronous snapshot of current prop values — no pointer required */
    value: Record<string, unknown>;
    /** Pointer root for use with val() / onChange() */
    props: Record<string, unknown>;
    /**
     * High-level subscription: fires callback with full props snapshot on every change.
     * Returns an unsubscribe function.
     */
    onValuesChange(fn: (values: Record<string, unknown>) => void): () => void;
  }

  export function getProject(name: string, config?: { state?: Record<string, unknown> }): IProject;

  export const types: {
    number(value: number, opts?: { range?: [number, number] }): number;
    string(value: string, opts?: Record<string, unknown>): string;
    boolean(value: boolean, opts?: Record<string, unknown>): boolean;
  };

  /** Synchronous read of a pointer value */
  export function val<T>(pointer: T): T;

  /** Subscribe to pointer changes — returns an unsubscribe function */
  export function onChange<T>(pointer: T, callback: (value: T) => void): () => void;
}

declare module '@theatre/r3f' {
  import type { FC, ReactNode } from 'react';
  import type { ISheet } from '@theatre/core';

  export interface SheetProviderProps {
    sheet: ISheet;
    children?: ReactNode;
  }

  export const SheetProvider: FC<SheetProviderProps>;
}

declare module '@theatre/studio' {
  interface IStudio {
    [x: string]: any;
    /** Initialize the Studio UI. Idempotent — safe to call multiple times. */
    initialize(config?: Record<string, unknown>): void;
  }
  const studio: IStudio;
  export default studio;
}
