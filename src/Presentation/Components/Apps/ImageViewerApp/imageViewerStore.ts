import { create } from 'zustand';

interface WindowZoomState {
  userZoom: number;
  calculatedZoom: number;
  fitToWindow: boolean;
}

interface ImageViewerStore {
  states: Record<string, WindowZoomState>;

  getUserZoom: (windowId: string) => number;
  getCalculatedZoom: (windowId: string) => number;
  getFitToWindow: (windowId: string) => boolean;
  getDisplayZoom: (windowId: string) => number;

  setUserZoom: (windowId: string, zoom: number) => void;
  setFitToWindow: (windowId: string, fitToWindow: boolean) => void;
  updateCalculatedZoom: (
    windowId: string,
    imageDims: { width: number; height: number },
    containerDims: { width: number; height: number },
  ) => void;

  reset: (windowId: string) => void;
}

const DEFAULT_STATE: WindowZoomState = {
  userZoom: 100,
  calculatedZoom: 100,
  fitToWindow: true,
};

export const useImageViewerStore = create<ImageViewerStore>((set, get) => ({
  states: {},

  getUserZoom: id => get().states[id]?.userZoom ?? 100,
  getCalculatedZoom: id => get().states[id]?.calculatedZoom ?? 100,
  getFitToWindow: id => get().states[id]?.fitToWindow ?? true,
  getDisplayZoom: id => {
    const state = get().states[id];
    if (!state) return 100;
    return state.fitToWindow ? state.calculatedZoom : state.userZoom;
  },

  setUserZoom: (id, zoom) =>
    set(s => ({
      states: {
        ...s.states,
        [id]: { ...(s.states[id] ?? DEFAULT_STATE), userZoom: zoom, fitToWindow: false },
      },
    })),

  setFitToWindow: (id, fitToWindow) =>
    set(s => ({
      states: {
        ...s.states,
        [id]: { ...(s.states[id] ?? DEFAULT_STATE), fitToWindow },
      },
    })),

  updateCalculatedZoom: (id, imageDims, containerDims) => {
    const scale = Math.min(
      containerDims.width / imageDims.width,
      containerDims.height / imageDims.height,
    );
    const calculatedZoom = Math.round(scale * 100);
    set(s => ({
      states: {
        ...s.states,
        [id]: { ...(s.states[id] ?? DEFAULT_STATE), calculatedZoom },
      },
    }));
  },

  reset: id =>
    set(s => ({
      states: { ...s.states, [id]: DEFAULT_STATE },
    })),
}));

export const useUserZoom = (windowId: string) =>
  useImageViewerStore(s => s.states[windowId]?.userZoom ?? 100);

export const useCalculatedZoom = (windowId: string) =>
  useImageViewerStore(s => s.states[windowId]?.calculatedZoom ?? 100);

export const useFitToWindow = (windowId: string) =>
  useImageViewerStore(s => s.states[windowId]?.fitToWindow ?? true);

export const useDisplayZoom = (windowId: string) =>
  useImageViewerStore(s => {
    const state = s.states[windowId];
    if (!state) return 100;
    return state.fitToWindow ? state.calculatedZoom : state.userZoom;
  });
