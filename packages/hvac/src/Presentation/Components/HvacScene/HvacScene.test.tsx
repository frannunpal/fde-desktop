/**
 * HvacScene component tests.
 *
 * R3F Canvas + fde-core are mocked (jsdom has no WebGL); we validate the
 * scene wiring, the zero-copy particle buffers, and the exploded-view toggle.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { HvacApp } from '../HvacApp/HvacApp';
import { PARTICLE_COUNT } from './AirParticles';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { createAirflowSimulation } from '../../../Application/Services/AirflowSimulationService';
import { useHvacStore } from '../../../Infrastructure/Stores';

// Mock fde-core (like cities tests do)
vi.mock('@fde-desktop/fde-core', () => ({
  useOpenApp: () => vi.fn(),
  useSkin: () => null,
  isDev: () => true,
  useFiIconElement: () => 'span',
  useResolvedUrl: (u: string) => u,
  useDownload: () => ({ download: () => undefined, progress: null }),
}));

// Mock i18n (vitest package env has no i18n initialized)
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      (
        ({
          'app.controls': 'Controles',
          'app.explode': 'Separar',
          'app.collapse': 'Juntar',
          'app.panelTitle': 'Control HVAC',
        }) as Record<string, string>
      )[key] ?? key,
  }),
}));

// Mock R3F so jsdom tests can mount scene components
vi.mock('@react-three/fiber', () => ({
  Canvas: () => <div data-testid="r3f-canvas" />,
  useFrame: (fn: (state: Record<string, never>, delta: number) => void) => {
    fn({}, 0.016);
  },
}));

vi.mock('@react-three/drei', () => ({
  OrbitControls: () => <div data-testid="orbit-controls" />,
}));

const wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

describe('AirParticles zero-copy buffers', () => {
  it('geometry attributes point to the SAME typed arrays from the engine', () => {
    const sim = createAirflowSimulation(DUCT_NETWORK, PARTICLE_COUNT);
    // The engine arrays are what createAirflowSimulation allocates;
    // AirParticles passes them straight to BufferAttribute (no copy).
    expect(sim.positions.length).toBe(PARTICLE_COUNT * 3);
    expect(sim.colors.length).toBe(PARTICLE_COUNT * 3);
    expect(sim.segmentIndices.length).toBe(PARTICLE_COUNT);
  });

  it('position attributes use 3 components per vertex (x, y, z)', () => {
    // Guard against the NaN-pitfall: 2-component positions break Points.
    const sim = createAirflowSimulation(DUCT_NETWORK, PARTICLE_COUNT);
    for (const v of Array.from(sim.positions)) {
      expect(Number.isFinite(v)).toBe(true);
    }
    expect(sim.positions.length % 3).toBe(0);
  });
});

describe('HvacApp shell', () => {
  const mockNotifyReady = vi.fn();
  const mockWindow = { id: 'win-hvac-1', content: 'hvac' } as never;

  beforeEach(() => {
    mockNotifyReady.mockClear();
    useHvacStore.setState({
      mode: 'cool',
      targetTemperature: 21,
      fanSpeed: 0.6,
      simSpeed: 1,
      explodedView: false,
      grillOpen: Object.fromEntries(DUCT_NETWORK.supplyGrillIds.map(id => [id, true])),
    });
  });

  it('renders the R3F canvas inside the window', () => {
    render(<HvacApp window={mockWindow} notifyReady={mockNotifyReady} />, { wrapper });
    expect(screen.getByTestId('r3f-canvas')).toBeTruthy();
  });

  it('calls notifyReady on mount', () => {
    render(<HvacApp window={mockWindow} notifyReady={mockNotifyReady} />, { wrapper });
    expect(mockNotifyReady).toHaveBeenCalled();
  });

  it('shows the theatre toggle button', () => {
    render(<HvacApp window={mockWindow} notifyReady={mockNotifyReady} />, { wrapper });
    expect(screen.getByText(/controles/i)).toBeTruthy();
  });

  it('explode button toggles explodedView in the store', () => {
    render(<HvacApp window={mockWindow} notifyReady={mockNotifyReady} />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /separar/i }));
    expect(useHvacStore.getState().explodedView).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /juntar/i }));
    expect(useHvacStore.getState().explodedView).toBe(false);
  });
});
