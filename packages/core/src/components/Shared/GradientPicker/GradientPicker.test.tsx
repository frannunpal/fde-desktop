// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import GradientPicker from './GradientPicker';
import 'fake-indexeddb/auto';

const theme = createTheme({});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

describe('GradientPicker', () => {
  it('renders gradient type SegmentedControl', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByText('wallpaper.linear')).toBeInTheDocument();
    expect(screen.getByText('wallpaper.radial')).toBeInTheDocument();
    expect(screen.getByText('wallpaper.conic')).toBeInTheDocument();
  });

  it('renders angle slider for linear type', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByLabelText('wallpaper.angle')).toBeInTheDocument();
  });

  it('calls onChange on mount with initial config', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    expect(onChange).toHaveBeenCalled();
  });

  it('addNoise switch is checked by default - regression test', () => {
    const onChange = vi.fn();
    render(<GradientPicker value="" onChange={onChange} />, { wrapper: Wrapper });
    const firstCall = onChange.mock.calls[0][0] as { hasNoise: boolean };
    expect(firstCall.hasNoise).toBe(true);
  });

  it('returns hasNoise: true in onChange when addNoise is enabled', () => {
    const onChange = vi.fn();
    render(<GradientPicker value="" onChange={onChange} />, { wrapper: Wrapper });
    const firstCall = onChange.mock.calls[0][0] as { hasNoise: boolean };
    expect(firstCall.hasNoise).toBe(true);
  });

  it('returns noiseOpacity in onChange when addNoise is enabled', () => {
    const onChange = vi.fn();
    render(<GradientPicker value="" onChange={onChange} />, { wrapper: Wrapper });
    const firstCall = onChange.mock.calls[0][0] as { noiseOpacity: number };
    expect(firstCall.noiseOpacity).toBe(30);
  });

  it('renders preset Select', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getAllByLabelText('wallpaper.gradientPreset').length).toBeGreaterThanOrEqual(1);
  });

  it('renders add color button when fewer than 5 colors', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByText('wallpaper.addColor')).toBeInTheDocument();
  });

  it('does not render add color button with 5 colors', () => {
    const onChange = vi.fn();
    const fiveColorGradient =
      'linear-gradient(90deg, #f00 0%, #fa0 25%, #ff0 50%, #0f0 75%, #00f 100%)';
    render(<GradientPicker value={fiveColorGradient} onChange={onChange} />, { wrapper: Wrapper });
    expect(screen.queryByText('wallpaper.addColor')).not.toBeInTheDocument();
  });

  it('renders remove buttons when more than 2 colors', () => {
    const onChange = vi.fn();
    const threeColorGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)';
    render(<GradientPicker value={threeColorGradient} onChange={onChange} />, { wrapper: Wrapper });
    const removeButtons = screen.getAllByLabelText('wallpaper.removeColor');
    expect(removeButtons.length).toBe(3);
  });

  it('does not render remove buttons with exactly 2 colors', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.queryByLabelText('wallpaper.removeColor')).not.toBeInTheDocument();
  });

  it('switches to radial type and hides angle slider', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    fireEvent.click(screen.getByText('wallpaper.radial'));
    expect(screen.queryByLabelText('wallpaper.angle')).not.toBeInTheDocument();
  });

  it('uses default config when value is empty', () => {
    const onChange = vi.fn();
    render(<GradientPicker value="" onChange={onChange} />, { wrapper: Wrapper });
    const firstCall = onChange.mock.calls[0][0] as { wallpaperCSS: string };
    expect(firstCall.wallpaperCSS).toMatch(/linear-gradient|radial-gradient|conic-gradient/);
  });

  it('clicking Add color triggers onChange with one more color stop', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );
    onChange.mockClear();

    fireEvent.click(screen.getByText('wallpaper.addColor'));

    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0] as {
      wallpaperCSS: string;
    };
    const stops = lastCall.wallpaperCSS.match(/#[0-9a-fA-F]{3,6}/g);
    expect(stops).toHaveLength(3);
  });

  it('clicking Remove color triggers onChange with one fewer color stop', () => {
    const onChange = vi.fn();
    const threeColorGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)';
    render(<GradientPicker value={threeColorGradient} onChange={onChange} />, { wrapper: Wrapper });
    onChange.mockClear();

    const removeButtons = screen.getAllByLabelText('wallpaper.removeColor');
    fireEvent.click(removeButtons[0]);

    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0] as {
      wallpaperCSS: string;
    };
    const stops = lastCall.wallpaperCSS.match(/#[0-9a-fA-F]{3,6}/g);
    expect(stops).toHaveLength(2);
  });

  it('switches to conic type and hides angle slider', () => {
    const onChange = vi.fn();
    render(
      <GradientPicker
        value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );

    fireEvent.click(screen.getByText('wallpaper.conic'));

    expect(screen.queryByLabelText('wallpaper.angle')).not.toBeInTheDocument();
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0] as {
      wallpaperCSS: string;
    };
    expect(lastCall.wallpaperCSS).toContain('conic-gradient');
  });
});
