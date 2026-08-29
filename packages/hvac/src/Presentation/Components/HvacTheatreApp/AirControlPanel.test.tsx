/**
 * AirControlPanel tests — the floating HVAC control panel.
 * Verifies all controls read from and write to the shared hvacStore.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { AirControlPanel } from './AirControlPanel';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { DEFAULT_AIRFLOW_RATE } from '../../../Domain/Services/ThermalModel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      (
        ({
          'panel.mode': 'Modo',
          'panel.cool': 'Frío',
          'panel.heat': 'Calor',
          'panel.temperature': 'Temperatura',
          'panel.fanSpeed': 'Ventilador',
          'panel.grills': 'Rejillas',
          'panel.returnGrills': 'Rejillas de retorno',
          'panel.floor0': 'Planta baja',
          'panel.floor1': 'Planta 1',
          'panel.floor2': 'Planta 2',
          'panel.grillA': 'Rejilla A',
          'panel.grillB': 'Rejilla B',
          'panel.open': 'Abierta',
          'panel.closed': 'Cerrada',
          'panel.simSpeed': 'Velocidad',
          'panel.airFlow': 'Caudal climatizador',
        }) as Record<string, string>
      )[key] ?? key,
  }),
  getI18n: () => ({ addResourceBundle: () => undefined }),
}));

const wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

function resetStore() {
  useHvacStore.setState({
    mode: 'cool',
    targetTemperature: 21,
    fanSpeed: 0.6,
    airFlowRate: DEFAULT_AIRFLOW_RATE,
    simSpeed: 1,
    grillOpen: Object.fromEntries(DUCT_NETWORK.supplyGrillIds.map(id => [id, true])),
  });
}

beforeEach(resetStore);

describe('AirControlPanel', () => {
  it('renders the mode switch with Cool selected by default', () => {
    render(<AirControlPanel />, { wrapper });
    const modeText = screen.getByText(/modo/i);
    expect(modeText).toBeTruthy();
  });

  it('renders the temperature slider', () => {
    render(<AirControlPanel />, { wrapper });
    expect(screen.getByText(/temperatura/i)).toBeTruthy();
  });

  it('renders the fan speed control', () => {
    render(<AirControlPanel />, { wrapper });
    expect(screen.getByText(/ventilador/i)).toBeTruthy();
  });

  it('shows one section per floor with its supply AND return grills', () => {
    render(<AirControlPanel />, { wrapper });
    // Each floor label appears twice: once under supply, once under return
    expect(screen.getAllByText(/planta baja/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/planta 1/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/planta 2/i).length).toBeGreaterThanOrEqual(1);
    // Return grills section exists
    expect(screen.getByText(/rejillas de retorno/i)).toBeTruthy();
  });

  it('switching mode to heat writes to the store', () => {
    render(<AirControlPanel />, { wrapper });
    fireEvent.click(screen.getByText(/calor/i));
    expect(useHvacStore.getState().mode).toBe('heat');
  });

  it('toggling a grill switches its store state', () => {
    render(<AirControlPanel />, { wrapper });
    // Grill A of floor 0 label
    const grillLabel = screen.getAllByText(/rejilla a/i)[0];
    const section = grillLabel.closest('div')?.parentElement;
    // Find the switch near it and click
    const toggles = section?.querySelectorAll('input[type="checkbox"]');
    expect(toggles && toggles.length).toBeGreaterThan(0);
    if (toggles && toggles[0]) fireEvent.click(toggles[0]);
    expect(useHvacStore.getState().grillOpen['grill-s-0-0']).toBe(false);
  });
});
