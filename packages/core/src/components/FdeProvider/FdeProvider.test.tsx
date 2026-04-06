// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { FdeProvider } from './FdeProvider';
import { useFdeContext } from './useFdeContext';
import type { IFileSystem } from '../../interfaces/IFileSystem';

class MockFileSystem implements IFileSystem {
  private ready = false;
  private shouldFail = false;
  private failError: Error | null = null;

  constructor(options?: { shouldFail?: boolean; error?: Error }) {
    this.shouldFail = options?.shouldFail ?? false;
    this.failError = options?.error ?? null;
  }

  async initialize(): Promise<void> {
    if (this.shouldFail) {
      throw this.failError ?? new Error('Initialization failed');
    }
    this.ready = true;
  }

  async reinitialize(): Promise<void> {
    this.ready = false;
    await this.initialize();
  }

  isReady(): boolean {
    return this.ready;
  }

  isEmpty(): boolean {
    return true;
  }

  getNode(): undefined {
    return undefined;
  }

  getChildren(): [] {
    return [];
  }

  getRootNodes(): [] {
    return [];
  }

  getAllNodes(): [] {
    return [];
  }

  async createFile(): Promise<never> {
    throw new Error('Not implemented');
  }

  async createFolder(): Promise<never> {
    throw new Error('Not implemented');
  }

  async updateFile(): Promise<never> {
    throw new Error('Not implemented');
  }

  async move(): Promise<never> {
    throw new Error('Not implemented');
  }

  async delete(): Promise<void> {}
  async readFile(): Promise<string> {
    return '';
  }
  async writeFile(): Promise<void> {}
  async saveBlob(): Promise<string> {
    return '';
  }
  async getBlob(): Promise<null> {
    return null;
  }
  async toBlobUrl(): Promise<null> {
    return null;
  }
  async seed(): Promise<void> {}
  async mergeSeed(): Promise<void> {}
  async getManifestSha(): Promise<null> {
    return null;
  }
  async saveManifestSha(): Promise<void> {}
  async clearAll(): Promise<void> {}
}

function ContextCapture({
  onCapture,
}: {
  onCapture: (ctx: ReturnType<typeof useFdeContext>) => void;
}): null {
  const ctx = useFdeContext();
  onCapture(ctx);
  return null;
}

describe('FdeProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should render children after successful initialization', async () => {
      const fs = new MockFileSystem();

      render(
        <FdeProvider fileSystem={fs}>
          <div data-testid="child">Test Child</div>
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('child')).toBeInTheDocument();
      });
    });

    it('should render fallback while initializing', async () => {
      const fs = new MockFileSystem();

      render(
        <FdeProvider fileSystem={fs} fallback={<div data-testid="fallback">Loading...</div>}>
          <div data-testid="child">Test Child</div>
        </FdeProvider>,
      );

      expect(screen.getByTestId('fallback')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByTestId('child')).toBeInTheDocument();
      });
    });

    it('should call fileSystem.initialize on mount', async () => {
      const fs = new MockFileSystem();
      const initSpy = vi.spyOn(fs, 'initialize');

      render(
        <FdeProvider fileSystem={fs}>
          <div>Child</div>
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(initSpy).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('error handling', () => {
    it('should render fallback on initialization error', async () => {
      const fs = new MockFileSystem({ shouldFail: true });

      render(
        <FdeProvider fileSystem={fs} fallback={<div data-testid="error-fallback">Error</div>}>
          <div data-testid="child">Test Child</div>
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('error-fallback')).toBeInTheDocument();
        expect(screen.queryByTestId('child')).not.toBeInTheDocument();
      });
    });

    it('should call onError callback on error', async () => {
      const error = new Error('Custom error');
      const fs = new MockFileSystem({ shouldFail: true, error });
      const onError = vi.fn();

      render(
        <FdeProvider fileSystem={fs} onError={onError}>
          <div>Child</div>
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(error);
      });
    });
  });

  describe('useFdeContext hook', () => {
    it('should throw error when used outside provider', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      const UseContextOutsideProvider = (): null => {
        useFdeContext();
        return null;
      };

      expect(() => render(<UseContextOutsideProvider />)).toThrow(
        'useFdeContext must be used within an FdeProvider',
      );

      consoleError.mockRestore();
    });

    it('should provide fs when ready', async () => {
      const fs = new MockFileSystem();
      const ctxRef = { current: null as ReturnType<typeof useFdeContext> | null };

      render(
        <FdeProvider fileSystem={fs}>
          <ContextCapture
            onCapture={ctx => {
              ctxRef.current = ctx;
            }}
          />
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(ctxRef.current!.isReady).toBe(true);
        expect(ctxRef.current!.fs).toBe(fs);
      });
    });

    it('should provide theme context', async () => {
      const fs = new MockFileSystem();
      const ctxRef = { current: null as ReturnType<typeof useFdeContext> | null };

      render(
        <FdeProvider fileSystem={fs}>
          <ContextCapture
            onCapture={ctx => {
              ctxRef.current = ctx;
            }}
          />
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(ctxRef.current!.theme).toBeDefined();
        expect(ctxRef.current!.theme.mode).toBe('light');
      });
    });

    it('should use initialMode for theme', async () => {
      const fs = new MockFileSystem();
      const ctxRef = { current: null as ReturnType<typeof useFdeContext> | null };

      render(
        <FdeProvider fileSystem={fs} initialMode="dark">
          <ContextCapture
            onCapture={ctx => {
              ctxRef.current = ctx;
            }}
          />
        </FdeProvider>,
      );

      await waitFor(() => {
        expect(ctxRef.current!.theme.mode).toBe('dark');
      });
    });
  });
});
