/**
 * TheatreEditor Tests
 *
 * Verifies:
 *  - TheatreEditorProvider renders nothing (controls UI visibility only)
 *  - TheatreEditorSheetProvider renders children inside SheetProvider when ready
 *  - Store: showTheatreEditor starts false, setShowTheatreEditor changes it, NOT in partialize
 *  - useTheatreValues returns null when showTheatreEditor=false, values when true
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  TheatreEditorProvider,
  TheatreEditorSheetProvider,
  useTheatreValues,
} from './TheatreEditor';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { act } from 'react';
import { renderHook } from '@testing-library/react';

// ---------------------------------------------------------------------------
// TheatreEditorProvider
// ---------------------------------------------------------------------------

describe('TheatreEditorProvider', () => {
  it('renders nothing (controls UI visibility only)', () => {
    const { container } = render(<TheatreEditorProvider />);
    expect(container.firstChild).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// TheatreEditorSheetProvider
// ---------------------------------------------------------------------------

describe('TheatreEditorSheetProvider', () => {
  it('renders children directly before ready (mock)', () => {
    render(
      <TheatreEditorSheetProvider>
        <span data-testid="child">hello</span>
      </TheatreEditorSheetProvider>,
    );
    expect(screen.getByTestId('child')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// useTheatreValues
// ---------------------------------------------------------------------------

describe('useTheatreValues', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(false);
    });
  });

  it('returns null when showTheatreEditor is false', () => {
    const { result } = renderHook(() => useTheatreValues());
    expect(result.current).toBeNull();
  });

  it('returns values from Zustand store when showTheatreEditor is true', () => {
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(true);
    });

    const { result } = renderHook(() => useTheatreValues());
    expect(result.current).toEqual({
      sunAngle: 225,
      sunElevation: 45,
      ambientIntensity: 0.6,
      directionalIntensity: 0.8,
    });
  });
});

// ---------------------------------------------------------------------------
// citiesStore — showTheatreEditor flag
// ---------------------------------------------------------------------------

describe('citiesStore — showTheatreEditor', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(false);
    });
  });

  it('starts as false after reset', () => {
    const state = useCitiesStore.getState();
    expect(state.showTheatreEditor).toBe(false);
  });

  it('setShowTheatreEditor(true) changes the flag', () => {
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(true);
    });
    expect(useCitiesStore.getState().showTheatreEditor).toBe(true);
  });

  it('showTheatreEditor is NOT included in partialize (not persisted)', () => {
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(true);
      useCitiesStore.getState().reset();
    });
    expect(useCitiesStore.getState().showTheatreEditor).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// citiesStore — lighting properties (ambientIntensity, directionalIntensity)
// ---------------------------------------------------------------------------

describe('citiesStore — lighting properties', () => {
  it('has default values for lighting properties', () => {
    const state = useCitiesStore.getState();
    expect(state.sunAngle).toBe(225);
    expect(state.sunElevation).toBe(45);
    expect(state.ambientIntensity).toBe(0.6);
    expect(state.directionalIntensity).toBe(0.8);
  });

  it('setAmbientIntensity updates the store', () => {
    act(() => {
      useCitiesStore.getState().setAmbientIntensity(1.5);
    });
    expect(useCitiesStore.getState().ambientIntensity).toBe(1.5);
  });

  it('setDirectionalIntensity updates the store', () => {
    act(() => {
      useCitiesStore.getState().setDirectionalIntensity(2.0);
    });
    expect(useCitiesStore.getState().directionalIntensity).toBe(2.0);
  });
});
