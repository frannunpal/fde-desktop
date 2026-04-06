// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { FC } from 'react';
import { DragDropProvider } from './index';

const TestComponent: FC<{
  onDrop?: () => void;
}> = ({ onDrop }) => {
  return (
    <DragDropProvider onDrop={onDrop || vi.fn()}>
      <div data-testid="test-child">Test</div>
    </DragDropProvider>
  );
};

describe('DragDropProvider', () => {
  it('should render children', () => {
    render(<TestComponent />);
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('should accept onDrop callback', () => {
    const onDrop = vi.fn();
    render(<TestComponent onDrop={onDrop} />);
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('should accept optional onCancel callback', () => {
    const onDrop = vi.fn();
    const onCancel = vi.fn();
    render(
      <DragDropProvider onDrop={onDrop} onCancel={onCancel}>
        <div data-testid="test-child">Test</div>
      </DragDropProvider>,
    );
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });
});
