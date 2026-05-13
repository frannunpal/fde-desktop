/**
 * pickSelectorStore — Zustand store for Pick Selector communication
 *
 * Mediates between the child window (OnboardingEditorApp) and the
 * parent window (the app being edited) during visual element selection.
 * Clicks update the selector without closing the mode; user clicks "Done" to finish.
 */
import { create } from 'zustand';

export interface PickSelectorResult {
  /** CSS selector for the picked element (e.g. "[data-testid='hero']") */
  selector: string;
  /** HTML outerHTML of the picked element (for bullet preview) */
  html: string;
  /** Tag name of the picked element */
  tagName: string;
}

export interface PickSelectorState {
  /** Whether pick selector mode is active */
  active: boolean;
  /** The appId of the parent window being edited */
  parentAppId: string | null;
  /** The result of the most recent pick */
  result: PickSelectorResult | null;
  /** Error message if pick failed */
  error: string | null;

  /** Start pick selector mode */
  startPick: (parentAppId: string) => void;
  /** Update the selector without closing (called on hover-click) */
  setPick: (result: PickSelectorResult) => void;
  /** Finish picking (close mode) */
  donePick: () => void;
  /** Cancel pick selector mode */
  cancelPick: () => void;
}

export const usePickSelectorStore = create<PickSelectorState>()((set) => ({
  active: false,
  parentAppId: null,
  result: null,
  error: null,

  startPick: (parentAppId) =>
    set({ active: true, parentAppId, result: null, error: null }),

  setPick: (result) =>
    set({ result, error: null }),

  donePick: () =>
    set({ active: false, parentAppId: null, error: null, result: null }),

  cancelPick: () =>
    set({ active: false, parentAppId: null, error: 'Pick cancelled', result: null }),
}));
