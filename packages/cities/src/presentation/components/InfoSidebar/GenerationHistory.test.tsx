/**
 * GenerationHistory Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { GenerationHistory } from './GenerationHistory';

// Mock the store module
const mockSetSeed = vi.fn();
const mockClearHistory = vi.fn();

let mockState = {
  generationHistory: [] as Array<{ seed: string; timestamp: number; derivedFromParams: boolean }>,
  seed: 'test-seed',
  setSeed: mockSetSeed,
  clearHistory: mockClearHistory,
};

vi.mock('../../../infrastructure/stores/citiesStore', () => ({
  useCitiesStore: (selector: (s: typeof mockState) => unknown) => selector(mockState),
}));

const renderWithMantine = (ui: React.ReactNode) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe('GenerationHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = {
      generationHistory: [],
      seed: 'test-seed',
      setSeed: mockSetSeed,
      clearHistory: mockClearHistory,
    };
  });

  it('should render nothing when history is empty', () => {
    mockState.generationHistory = [];
    const { queryByText } = renderWithMantine(<GenerationHistory />);
    // No history content should be visible
    expect(queryByText('History')).toBeNull();
  });

  it('should render history entries', () => {
    mockState.generationHistory = [
      { seed: 'seed-1', timestamp: Date.now() - 300000, derivedFromParams: false },
      { seed: 'seed-2', timestamp: Date.now() - 600000, derivedFromParams: true },
    ];

    renderWithMantine(<GenerationHistory />);

    // Should show the History section header
    expect(screen.getByText('History')).toBeTruthy();
  });

  it('should call setSeed when clicking regenerate', () => {
    mockState.generationHistory = [
      { seed: 'seed-1', timestamp: Date.now() - 300000, derivedFromParams: false },
    ];

    renderWithMantine(<GenerationHistory />);

    const regenerateButton = screen.getByTitle('Regenerate this seed');
    fireEvent.click(regenerateButton);

    expect(mockSetSeed).toHaveBeenCalledWith('seed-1');
  });

  it('should clear history when clear button is clicked', () => {
    mockState.generationHistory = [
      { seed: 'seed-1', timestamp: Date.now() - 300000, derivedFromParams: false },
    ];

    renderWithMantine(<GenerationHistory />);

    const clearButton = screen.getByTitle('Clear history');
    fireEvent.click(clearButton);

    expect(mockClearHistory).toHaveBeenCalled();
  });
});