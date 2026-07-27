/**
 * SettingsPanel Tests
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { SettingsPanel } from './SettingsPanel';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

vi.mock('@fde-desktop/fde-core', () => ({
  useFiIconElement: (name: string) => <svg data-testid={`mock-icon-${name}`} />,
  isDev: () => false,
}));

// =============================================================================
// Helpers
// =============================================================================
function createDropEvent(file: File): Partial<React.DragEvent> {
  return {
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    dataTransfer: {
      files: [file],
      items: [],
      types: [],
      clearData: vi.fn(),
      getData: vi.fn(),
      setData: vi.fn(),
      setDragImage: vi.fn(),
      dropEffect: 'none' as DataTransfer['dropEffect'],
      effectAllowed: 'none' as DataTransfer['effectAllowed'],
      addElement: vi.fn(),
    } as unknown as DataTransfer,
  } as unknown as React.DragEvent;
}

/** Drop zone renders "Drag & drop" — use getAllByText and pick the last (interactive) one */
function getDropZone(): HTMLElement {
  const els = screen.getAllByText(/[Dd]rag.*drop/);
  // The actual drop zone is the last one (the description text is first)
  return els[els.length - 1].closest('div')!;
}

// =============================================================================
// Mantine wrapper
// =============================================================================
const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

// =============================================================================
// Suite
// =============================================================================

describe('SettingsPanel', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  it('renders Settings header', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText('Settings')).toBeTruthy();
  });

  it('renders About section', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText('About Cities')).toBeTruthy();
    expect(screen.getByText(/FDE Desktop/)).toBeTruthy();
  });

  it('renders Save Configuration section with download button', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText('Save Configuration')).toBeTruthy();
    expect(screen.getByText('Download JSON')).toBeTruthy();
  });

  it('renders Load Configuration section with file input and drop zone', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText('Load Configuration')).toBeTruthy();
    expect(screen.getByText('Click to select a .json file')).toBeTruthy();
    // Drop zone text appears at least once
    expect(screen.getAllByText(/[Dd]rag.*drop/).length).toBeGreaterThanOrEqual(1);
  });

  it('shows success status after save', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );

    const btn = screen.getByText('Download JSON');
    fireEvent.click(btn);

    expect(screen.getByText('Configuration saved successfully')).toBeTruthy();
  });

  it('shows error for non-JSON drop', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );

    const dropZone = getDropZone();
    fireEvent.dragOver(dropZone);
    fireEvent.drop(
      dropZone,
      createDropEvent(new File(['test'], 'test.txt', { type: 'text/plain' })),
    );

    expect(screen.getByText(/Only \.json files are supported/)).toBeTruthy();
  });

  it('triggers drag visual state on dragover and reverts on dragleave', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );

    const dropZone = getDropZone();

    fireEvent.dragOver(dropZone);
    expect(screen.getByText('Drop file here')).toBeTruthy();

    fireEvent.dragLeave(dropZone);
    expect(screen.getAllByText(/[Dd]rag.*drop/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders Date & Time section with date picker and time slider', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText('Date & Time')).toBeTruthy();
    // Date input: a date-type input field
    const dateInput = document.querySelector('input[type="date"]');
    expect(dateInput).toBeTruthy();
    // Time slider: uses a slider with the store's timeOfDay value
    expect(screen.getByText('Date')).toBeTruthy();
    expect(screen.getByText('Time')).toBeTruthy();
  });

  it('shows geographic location when geoCoordinates are set', () => {
    useCitiesStore.getState().setGeoCoordinates({ lat: 40.4168, lon: -3.7038 });
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText(/Location:/)).toBeTruthy();
    expect(screen.getByText(/40.4168/)).toBeTruthy();
  });
});
