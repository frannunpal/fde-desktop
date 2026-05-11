import '@testing-library/jest-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// ResizeObserver mock (for Mantine components)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Window-dependent mocks - run after jsdom environment is ready
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// Mock getBoundingClientRect for layout calculations
Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
  width: 100,
  height: 100,
  top: 0,
  left: 0,
  bottom: 100,
  right: 100,
  x: 0,
  y: 0,
  toJSON: () => ({}),
});

// Mock scrollIntoView
Element.prototype.scrollIntoView = vi.fn();

// Mock scrollTo
window.scrollTo = vi.fn();

// Mock CSS modules
vi.mock('*.module.css', () => {
  const handler = new Proxy(
    {},
    {
      get(_, key: string) {
        return key;
      },
    },
  );
  return { default: handler };
});

// Mock Mantine Textarea autosize to avoid resize listener issues
vi.mock('@mantine/core', async importOriginal => {
  const original = await importOriginal<typeof import('@mantine/core')>();

  const MockTextarea = ({
    autosize: _autosize$,
    onChange,
    value,
    placeholder,
    disabled,
    onKeyDown,
    ...props
  }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
    <textarea
      data-testid="mock-textarea"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      onKeyDown={onKeyDown}
      {...props}
    />
  );

  return {
    ...original,
    Textarea: MockTextarea,
  };
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(async () => {
  cleanup();
  await new Promise(resolve => setTimeout(resolve, 0));
});
