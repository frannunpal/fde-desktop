// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from '../../src/components/Theme/ThemeProvider';
import {
  useSkin,
  useWindowControls,
  useWindowControlStyle,
} from '../../src/components/Theme/useSkin';
import type { FdeSkin, WindowControlStyle } from '../../src/interfaces';

// Mock the settings store
const mockSettingsStore = vi.fn();
vi.mock('../../src/stores/settingsStore', () => ({
  useSettingsStore: (
    selector: (state: {
      activeSkinId: string | null;
      windowControlStyle: WindowControlStyle;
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
      windowControlStyle: 'classic',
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
      windowControlStyle: 'classic',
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
      windowControlStyle: 'classic',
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
      windowControlStyle: 'classic',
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
      windowControlStyle: 'classic',
    });

    const skinRef = { current: null as FdeSkin | null };

    render(
      <ThemeProvider>
        <SkinCapture onCapture={skin => (skinRef.current = skin)} />
      </ThemeProvider>,
    );

    expect(skinRef.current).toBeNull();
  });
});

describe('useWindowControlStyle hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: 'classic',
    });
  });

  it('should return "classic" when style is classic', () => {
    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    expect(styleRef.current).toBe('classic');
  });

  it('should return "macos" when style is macos', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'dracula',
      windowControlStyle: 'macos',
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    expect(styleRef.current).toBe('macos');
  });

  it('should return "win93" when style is win93', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: 'win93',
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    expect(styleRef.current).toBe('win93');
  });

  it('should return "winxd" when style is winxd', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: 'winxd',
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    expect(styleRef.current).toBe('winxd');
  });

  it('should be independent of active color skin', () => {
    // Dracula skin + win93 controls — fully independent
    mockSettingsStore.mockReturnValue({
      activeSkinId: 'dracula',
      windowControlStyle: 'win93',
    });

    const styleRef = { current: '' };

    render(
      <ThemeProvider>
        <WindowControlsCapture onCapture={style => (styleRef.current = style)} />
      </ThemeProvider>,
    );

    expect(styleRef.current).toBe('win93');
  });
});

describe('useWindowControls hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: 'classic',
    });
  });

  it('should return classic controls when style is classic', () => {
    const controlsRef = { current: undefined as unknown };

    render(
      <ThemeProvider>
        <WindowControlsObjCapture onCapture={controls => (controlsRef.current = controls)} />
      </ThemeProvider>,
    );

    expect(controlsRef.current).toBeDefined();
    expect(controlsRef.current).toHaveProperty('close');
    expect(controlsRef.current).toHaveProperty('minimize');
    expect(controlsRef.current).toHaveProperty('maximize');
  });

  it('should return macos controls when style is macos', () => {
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

    expect(controlsRef.current).toBeDefined();
    expect(controlsRef.current).toHaveProperty('close');
  });

  it('should return win93 controls when style is win93', () => {
    mockSettingsStore.mockReturnValue({
      activeSkinId: null,
      windowControlStyle: 'win93',
    });

    const controlsRef = { current: undefined as unknown };

    render(
      <ThemeProvider>
        <WindowControlsObjCapture onCapture={controls => (controlsRef.current = controls)} />
      </ThemeProvider>,
    );

    expect(controlsRef.current).toBeDefined();
    expect(controlsRef.current).toHaveProperty('close');
  });
});
