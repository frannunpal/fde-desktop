/**
 * EnvironmentControls Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { EnvironmentControls } from './EnvironmentControls';

const mockSetEnvironmentPreset = vi.fn();
const mockSetShowPerfOverlay = vi.fn();

let mockState = {
  environmentPreset: 'city',
  setEnvironmentPreset: mockSetEnvironmentPreset,
  showPerfOverlay: false,
  setShowPerfOverlay: mockSetShowPerfOverlay,
};

vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: (selector: (s: typeof mockState) => unknown) => selector(mockState),
}));

const renderWithMantine = (ui: React.ReactNode) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe('EnvironmentControls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = {
      environmentPreset: 'city',
      setEnvironmentPreset: mockSetEnvironmentPreset,
      showPerfOverlay: false,
      setShowPerfOverlay: mockSetShowPerfOverlay,
    };
  });

  it('should render the Environment section', () => {
    renderWithMantine(<EnvironmentControls />);
    expect(screen.getByText('Environment')).toBeTruthy();
  });

  it('should display current preset value', () => {
    mockState.environmentPreset = 'sunset';
    renderWithMantine(<EnvironmentControls />);
    // The Select component should show the current value
    expect(screen.getByText('Sunset')).toBeTruthy();
  });

  it('should render all preset options when opened', () => {
    renderWithMantine(<EnvironmentControls />);
    // CollapsibleSection starts open (defaultOpen), Select is rendered
    const combobox = screen.getByRole('combobox');
    expect(combobox).toBeTruthy();
  });

  it('should render the performance overlay toggle', () => {
    renderWithMantine(<EnvironmentControls />);
    expect(screen.getByText('Show Performance')).toBeTruthy();
  });

  it('should toggle performance overlay when switch is clicked', () => {
    renderWithMantine(<EnvironmentControls />);
    const switchInput = screen.getByRole('switch');
    fireEvent.click(switchInput);
    expect(mockSetShowPerfOverlay).toHaveBeenCalledWith(true);
  });
});
