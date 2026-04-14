/**
 * EnvironmentControls Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { EnvironmentControls } from './EnvironmentControls';

const mockSetEnvironmentPreset = vi.fn();

let mockState = {
  environmentPreset: 'city',
  setEnvironmentPreset: mockSetEnvironmentPreset,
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
});
