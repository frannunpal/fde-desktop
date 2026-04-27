// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from '../../src/components/Theme/ThemeProvider';
import {
  useSkin,
  useWindowControls,
  useWindowControlStyle,
} from '../../src/components/Theme/useSkin';
import type { FdeSkin } from '../../src/interfaces';

// Mock the settings store
const mockSettingsStore = vi.fn();
vi.mock('../../src/stores/settingsStore', () => ({
  useSettingsStore: (
    selector: (state: {
      activeSkinId: string | null;
      windowControlStyle: string | null;
    }) => unknown,
  ) => selector(mockSettingsStore()),
}));

function SkinCapture({ onCapture }: { onCapture: (skin: FdeSkin | null) => void }): null {
  const skin = useSkin();
  onCapture(skin);
  return null;
}

function WindowControlsCapture({ onCapture }: { onCapture: (style: string) => void }): null {
  const style = useWindowControlStyle();
  onCapture(style);
  return null;
}

function WindowControlsObjCapture({ onCapture }: { onCapture: (controls: unknown) => void }): null {
  const controls = useWindowControls();
  onCapture(controls);
  return null;
}

describe('useSkin hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: null,
    });
  });

  it('should return null when no activeSkinId', () => {
    const skinRef = { current: null as FdeSkin | null };

    render(
      <ThemeProvider>
        <SkinCapture onCapture={skin => (skinRef.current = skin)} />
      </ThemeProvider>,
    );

    expect(skinRef.current).toBeNull();
  });

  it('should return dracula skin when activeSkinId is dracula', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'dracula',
      windowControlStyle: null,
    });

    const skinRef = { current: null as FdeSkin | null };

    render(
      <ThemeProvider>
        <SkinCapture onCapture={skin => (skinRef.current = skin)} />
      </ThemeProvider>,
    );

    expect(skinRef.current).not.toBeNull();
    expect(skinRef.current?.id).toBe('dracula');
    expect(skinRef.current?.name).toBe('Dracula');
  });

  it('should return nord skin when activeSkinId is nord', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'nord',
      windowControlStyle: null,
    });

    const skinRef = { current: null as FdeSkin | null };

    render(
      <ThemeProvider>
        <SkinCapture onCapture={skin => (skinRef.current = skin)} />
      </ThemeProvider>,
    );

    expect(skinRef.current?.id).toBe('nord');
    expect(skinRef.current?.name).toBe('Nord');
  });

  it('should return default skin when activeSkinId is default', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'default',
      windowControlStyle: null,
    });

    const skinRef = { current: null as FdeSkin | null };

    render(
      <ThemeProvider>
        <SkinCapture onCapture={skin => (skinRef.current = skin)} />
      </ThemeProvider>,
    );

    expect(skinRef.current?.id).toBe('default');
    expect(skinRef.current?.colors).toBeUndefined();
  });

  it('should return null when unknown skinId', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'unknown-skin',
      windowControlStyle: null,
    });

    const skinRef = { current: null as FdeSkin | null };

    render(
      <ThemeProvider>
        <SkinCapture onCapture={skin => (skinRef.current = skin)} />
      </ThemeProvider>,
    );

    // getSkinById returns null for unknown IDs
    expect(skinRef.current).toBeNull();
  });
});

describe('useWindowControlStyle hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: null,
    });
  });

  it('should return "default" when no skin and no override', () => {
    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    expect(styleRef.current).toBe('default');
  });

  it('should return skin windowControlStyle when skin has one', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'dracula',
      windowControlStyle: null,
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    // Dracula skin has windowControlStyle: 'macos'
    expect(styleRef.current).toBe('macos');
  });

  it('should return "default" for skin without windowControlStyle', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'nord',
      windowControlStyle: null,
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    // Nord skin has no windowControlStyle
    expect(styleRef.current).toBe('default');
  });

  it('should return override when windowControlStyle is set in settings', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'nord',
      windowControlStyle: 'macos',
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    // Override takes priority over skin style
    expect(styleRef.current).toBe('macos');
  });
});

describe('useWindowControls hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: null,
    });
  });

  it('should return undefined when no skin has custom controls', () => {
    const controlsRef = { current: undefined as unknown };

    render(
      <ThemeProvider>
        <WindowControlsObjCapture onCapture={controls => (controlsRef.current = controls)} />
      </ThemeProvider>,
    );

    expect(controlsRef.current).toBeUndefined();
  });

  it('should return getWindowControls result when windowControlStyle is set', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: 'macos',
    });

    const controlsRef = { current: undefined as unknown };

    render(
      <ThemeProvider>
        <WindowControlsObjCapture onCapture={controls => (controlsRef.current = controls)} />
      </ThemeProvider>,
    );

    // Should return the macos windowControls object
    expect(controlsRef.current).toBeDefined();
    expect(controlsRef.current).toHaveProperty('close');
  });
});
