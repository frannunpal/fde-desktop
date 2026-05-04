/**
 * Tests for DebugControls component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { DebugControls } from './DebugControls';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// Mock the store
vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: vi.fn(),
}));

// Helper to render with MantineProvider
const renderWithMantine = (ui: React.ReactNode) => {
  return render(<MantineProvider>{ui}</MantineProvider>);
};

describe('DebugControls', () => {
  const mockStore = {
    debugShowTensors: true,
    debugShowCenters: true,
    debugShowGridLines: false,
    tensorSpacing: 50,
    setDebugShowTensors: vi.fn(),
    setDebugShowCenters: vi.fn(),
    setDebugShowGridLines: vi.fn(),
    setTensorSpacing: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector: (state: typeof mockStore) => unknown) => selector(mockStore),
    );
  });

  it('renders all toggle switches', () => {
    renderWithMantine(<DebugControls />);

    expect(screen.getByText('Show Tensors')).toBeTruthy();
    expect(screen.getByText('Show Centers')).toBeTruthy();
    expect(screen.getByText('Show Grid Lines')).toBeTruthy();
  });

  it('renders tensor spacing slider', () => {
    renderWithMantine(<DebugControls />);

    expect(screen.getByText('Tensor Spacing')).toBeTruthy();
  });

  it('toggles call store actions when clicked', () => {
    renderWithMantine(<DebugControls />);

    // Click on "Show Tensors" toggle
    const tensorsSwitch = screen.getByRole('switch', { name: /show tensors/i });
    fireEvent.click(tensorsSwitch);
    expect(mockStore.setDebugShowTensors).toHaveBeenCalledWith(false);

    // Click on "Show Centers" toggle
    const centersSwitch = screen.getByRole('switch', { name: /show centers/i });
    fireEvent.click(centersSwitch);
    expect(mockStore.setDebugShowCenters).toHaveBeenCalledWith(false);

    // Click on "Show Grid Lines" toggle
    const gridLinesSwitch = screen.getByRole('switch', { name: /show grid lines/i });
    fireEvent.click(gridLinesSwitch);
    expect(mockStore.setDebugShowGridLines).toHaveBeenCalledWith(true);
  });

  it('displays correct initial values from store', () => {
    renderWithMantine(<DebugControls />);

    const tensorsSwitch = screen.getByRole('switch', { name: /show tensors/i });
    expect((tensorsSwitch as HTMLInputElement).checked).toBe(true);

    const centersSwitch = screen.getByRole('switch', { name: /show centers/i });
    expect((centersSwitch as HTMLInputElement).checked).toBe(true);

    const gridLinesSwitch = screen.getByRole('switch', { name: /show grid lines/i });
    expect((gridLinesSwitch as HTMLInputElement).checked).toBe(false);
  });
});
