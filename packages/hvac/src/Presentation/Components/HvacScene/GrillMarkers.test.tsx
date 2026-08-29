/**
 * GrillMarker interaction tests — clicking grills toggles their state
 * (Bug 3: the yellow return hatches now DO something).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { GrillMarker } from './GrillMarkers';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  getI18n: () => ({ addResourceBundle: () => undefined }),
}));

// Minimal R3F element mocks (jsdom has no WebGL intersection/tracing)
vi.mock('@react-three/fiber', () => ({
  useFrame: () => undefined,
}));

const wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

beforeEach(() => {
  useHvacStore.setState({
    grillOpen: Object.fromEntries(DUCT_NETWORK.supplyGrillIds.map(id => [id, true])),
    returnGrillOpen: Object.fromEntries(DUCT_NETWORK.returnGrillIds.map(id => [id, true])),
  });
});

describe('GrillMarker interaction (Bug 3)', () => {
  it('clicking a supply grill toggles grillOpen in the store', () => {
    render(<GrillMarker grillId="grill-s-0-0" kind="supply" />, { wrapper });
    expect(useHvacStore.getState().grillOpen['grill-s-0-0']).toBe(true);
    fireEvent.click(screen.getByTestId('grill-s-0-0-plate'));
    expect(useHvacStore.getState().grillOpen['grill-s-0-0']).toBe(false);
    fireEvent.click(screen.getByTestId('grill-s-0-0-plate'));
    expect(useHvacStore.getState().grillOpen['grill-s-0-0']).toBe(true);
  });

  it('clicking a RETURN grill toggles returnGrillOpen (yellow hatch now does something)', () => {
    render(<GrillMarker grillId="grill-r-0-0" kind="return" />, { wrapper });
    expect(useHvacStore.getState().returnGrillOpen['grill-r-0-0']).toBe(true);
    fireEvent.click(screen.getByTestId('grill-r-0-0-plate'));
    expect(useHvacStore.getState().returnGrillOpen['grill-r-0-0']).toBe(false);
    fireEvent.click(screen.getByTestId('grill-r-0-0-plate'));
    expect(useHvacStore.getState().returnGrillOpen['grill-r-0-0']).toBe(true);
  });
});
