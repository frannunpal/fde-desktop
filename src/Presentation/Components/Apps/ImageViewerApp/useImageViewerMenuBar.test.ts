import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useImageViewerMenuBarElements } from './useImageViewerMenuBar';

const mockStoreState: Record<
  string,
  { userZoom: number; calculatedZoom: number; fitToWindow: boolean }
> = {};
const mockStoreActions = {
  setUserZoom: vi.fn((id: string, zoom: number) => {
    mockStoreState[id] = {
      ...(mockStoreState[id] ?? { userZoom: 100, calculatedZoom: 100, fitToWindow: true }),
      userZoom: zoom,
      fitToWindow: false,
    };
  }),
  setFitToWindow: vi.fn((id: string, fitToWindow: boolean) => {
    mockStoreState[id] = {
      ...(mockStoreState[id] ?? { userZoom: 100, calculatedZoom: 100, fitToWindow: true }),
      fitToWindow,
    };
  }),
};

vi.mock('@presentation/Components/Apps/ImageViewerApp/imageViewerStore', () => ({
  useDisplayZoom: (id: string) => {
    const state = mockStoreState[id];
    if (!state) return 100;
    return state.fitToWindow ? state.calculatedZoom : state.userZoom;
  },
  useFitToWindow: (id: string) => mockStoreState[id]?.fitToWindow ?? true,
  useImageViewerStore: (selector: (s: typeof mockStoreActions) => unknown) =>
    selector(mockStoreActions),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('useImageViewerMenuBarElements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStoreState).forEach(key => delete mockStoreState[key]);
  });

  it('should return three elements (menu, switch, slider)', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    expect(result.current).toHaveLength(3);
    expect(result.current[0].type).toBe('menu');
    expect(result.current[1].type).toBe('switch');
    expect(result.current[2].type).toBe('slider');
  });

  it('should include File menu with open and exit items', () => {
    const onOpenPicker = vi.fn();
    const onExit = vi.fn();

    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onOpenPicker,
        onExit,
      }),
    );

    const fileMenu = result.current[0] as {
      type: string;
      label: string;
      items: Array<{ type: string; onClick?: () => void }>;
    };
    expect(fileMenu.type).toBe('menu');
    expect(fileMenu.label).toBe('menu.file');

    expect(fileMenu.items).toHaveLength(3);

    const openItem = fileMenu.items.find(i => i.type === 'item' && 'onClick' in i);
    expect(openItem).toBeDefined();
    openItem?.onClick?.();
    expect(onOpenPicker).toHaveBeenCalled();
  });

  it('should include switch with fitToWindow state', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const switchEl = result.current[1] as { type: string; label: string; checked: boolean };
    expect(switchEl.type).toBe('switch');
    expect(switchEl.label).toBe('imageViewer.fitToWindow');
    expect(switchEl.checked).toBe(true);
  });

  it('should include slider with zoom value', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const slider = result.current[2] as {
      type: string;
      label: string;
      min: number;
      max: number;
      value: number;
    };
    expect(slider.type).toBe('slider');
    expect(slider.min).toBe(10);
    expect(slider.max).toBe(200);
    expect(slider.value).toBe(100);
    expect(slider.label).toContain('100%');
  });

  it('should include marks on slider', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const slider = result.current[2] as {
      type: string;
      marks?: { value: number; label?: string }[];
    };
    expect(slider.marks).toBeDefined();
    expect(slider.marks).toHaveLength(5);
    expect(slider.marks?.[0]).toEqual({ value: 25, label: '25%' });
    expect(slider.marks?.[3]).toEqual({ value: 100, label: '100%' });
    expect(slider.marks?.[4]).toEqual({ value: 200, label: '200%' });
  });

  it('should include labelFormat function on slider', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const slider = result.current[2] as {
      type: string;
      labelFormat?: (value: number) => string;
    };
    expect(slider.labelFormat).toBeDefined();
    expect(slider.labelFormat?.(75)).toBe('75%');
    expect(slider.labelFormat?.(150)).toBe('150%');
  });

  it('should call setUserZoom when slider onChange is triggered', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const slider = result.current[2] as { onChange: (v: number) => void };
    slider.onChange(150);

    expect(mockStoreActions.setUserZoom).toHaveBeenCalledWith('window-1', 150);
  });

  it('should call setFitToWindow when switch onChange is triggered', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const switchEl = result.current[1] as { onChange: (v: boolean) => void };
    switchEl.onChange(false);

    expect(mockStoreActions.setFitToWindow).toHaveBeenCalledWith('window-1', false);
  });

  it('should display calculated zoom when fitToWindow is true', () => {
    mockStoreState['window-1'] = { userZoom: 150, calculatedZoom: 50, fitToWindow: true };

    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const slider = result.current[2] as { value: number; label: string };
    expect(slider.value).toBe(50);
    expect(slider.label).toContain('50%');
  });

  it('should display user zoom when fitToWindow is false', () => {
    mockStoreState['window-1'] = { userZoom: 200, calculatedZoom: 50, fitToWindow: false };

    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const slider = result.current[2] as { value: number; label: string };
    expect(slider.value).toBe(200);
    expect(slider.label).toContain('200%');
  });

  it('should handle missing onOpenPicker callback', () => {
    const { result } = renderHook(() =>
      useImageViewerMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const fileMenu = result.current[0] as {
      type: string;
      items: Array<{ type: string; onClick?: () => void }>;
    };
    const openItem = fileMenu.items.find(i => i.type === 'item');

    expect(() => openItem?.onClick?.()).not.toThrow();
  });
});
