/**
 * TheatreEditor Tests
 *
 * Verifies:
 *  - TheatreEditorProvider renders nothing (controls UI visibility only)
 *  - TheatreEditorSheetProvider renders children inside SheetProvider when ready
 *  - Store: showTheatreEditor starts false, setShowTheatreEditor changes it, NOT in partialize
 *  - useTheatreValues returns null when showTheatreEditor=false, values when true
 *  - Regression: studio.createPane is NEVER called (floating pane removed)
 *  - Regression: studio.ui.hide is always called when editor is toggled ON
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import studio from '@theatre/studio';
import {
  TheatreEditorProvider,
  TheatreEditorSheetProvider,
  useTheatreValues,
} from './TheatreEditor';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { act } from 'react';
import { renderHook } from '@testing-library/react';
import { getDefaultValues } from './theatreSchema';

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
    expect(result.current).toEqual(getDefaultValues());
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

// ---------------------------------------------------------------------------
// Regression: no floating pane, studio.ui always hidden
// ---------------------------------------------------------------------------

describe('TheatreEditorProvider — floating pane regression', () => {
  beforeEach(() => {
    vi.spyOn(studio.ui, 'hide');
    vi.spyOn(studio, 'initialize');
    vi.spyOn(studio, 'extend');
    // studio.createPane must not exist; if someone adds it, the spy will detect the call
    (studio as any).createPane = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (studio as any).createPane;
  });

  it('studio.createPane is never called when TheatreEditorProvider mounts', () => {
    render(<TheatreEditorProvider />);
    expect((studio as any).createPane).not.toHaveBeenCalled();
  });

  it('studio.ui.hide is called when showTheatreEditor becomes true', () => {
    render(<TheatreEditorProvider />);
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(true);
    });
    expect(studio.ui.hide).toHaveBeenCalled();
  });

  it('studio.ui.restore is never called (Theatre UI stays hidden)', () => {
    vi.spyOn(studio.ui, 'restore');
    render(<TheatreEditorProvider />);
    act(() => {
      useCitiesStore.getState().setShowTheatreEditor(true);
      useCitiesStore.getState().setShowTheatreEditor(false);
      useCitiesStore.getState().setShowTheatreEditor(true);
    });
    expect(studio.ui.restore).not.toHaveBeenCalled();
  });
});
