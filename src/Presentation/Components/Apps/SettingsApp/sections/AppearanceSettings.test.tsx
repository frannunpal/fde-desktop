// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { default: AppearanceSettings } = await import('./AppearanceSettings');

describe('AppearanceSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    useSettingsStore.setState({
      theme: {
        mode: 'light',
        desktop: '#f0f4f8',
        taskbar: 'rgba(255, 255, 255, 0.9)',
        window: '#ffffff',
        accent: '#339af0',
      },
      themeSetManually: false,
      customThemeColors: null,
      animationDuration: 0.3,
    });
  });

  it('renders all theme mode options', () => {
    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'common:theme.light' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'common:theme.dark' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'common:theme.system' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'common:theme.custom' })).toBeInTheDocument();
  });

  it('selects System by default when themeSetManually is false', () => {
    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'common:theme.system' })).toBeChecked();
  });

  it('selects Light when themeSetManually is true and mode is light', () => {
    useSettingsStore.setState({
      themeSetManually: true,
      theme: { mode: 'light', desktop: '', taskbar: '', window: '', accent: '' },
    });

    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'common:theme.light' })).toBeChecked();
  });

  it('selects Dark when themeSetManually is true and mode is dark', () => {
    useSettingsStore.setState({
      themeSetManually: true,
      theme: { mode: 'dark', desktop: '', taskbar: '', window: '', accent: '' },
    });

    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'common:theme.dark' })).toBeChecked();
  });

  it('calls setThemeAutomatic when System is selected', () => {
    useSettingsStore.setState({
      themeSetManually: true,
      theme: { mode: 'light', desktop: '', taskbar: '', window: '', accent: '' },
    });

    render(<AppearanceSettings />, { wrapper });

    fireEvent.click(screen.getByRole('radio', { name: 'common:theme.system' }));

    expect(useSettingsStore.getState().themeSetManually).toBe(false);
  });

  it('calls setThemeMode when Light is selected', () => {
    useSettingsStore.setState({
      themeSetManually: false,
    });

    render(<AppearanceSettings />, { wrapper });

    fireEvent.click(screen.getByRole('radio', { name: 'common:theme.light' }));

    expect(useSettingsStore.getState().theme.mode).toBe('light');
    expect(useSettingsStore.getState().themeSetManually).toBe(true);
  });

  it('calls setThemeMode when Dark is selected', () => {
    useSettingsStore.setState({
      themeSetManually: false,
    });

    render(<AppearanceSettings />, { wrapper });

    fireEvent.click(screen.getByRole('radio', { name: 'common:theme.dark' }));

    expect(useSettingsStore.getState().theme.mode).toBe('dark');
    expect(useSettingsStore.getState().themeSetManually).toBe(true);
  });

  it('shows color pickers when Custom is selected', () => {
    useSettingsStore.setState({
      customThemeColors: {
        taskbar: '#339af0',
        window: '#ffffff',
        accent: '#339af0',
      },
    });

    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByText('settings:appearance.taskbar')).toBeInTheDocument();
    expect(screen.getByText('settings:appearance.window')).toBeInTheDocument();
    expect(screen.getByText('settings:appearance.accent')).toBeInTheDocument();
  });

  it('shows color pickers but disabled when System is selected', () => {
    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByText('settings:appearance.taskbar')).toBeInTheDocument();
    expect(screen.getByText('settings:appearance.window')).toBeInTheDocument();
    expect(screen.getByText('settings:appearance.accent')).toBeInTheDocument();

    const colorInputs = screen.getAllByPlaceholderText('Custom color');
    expect(colorInputs[0]).toBeDisabled();
    expect(colorInputs[1]).toBeDisabled();
    expect(colorInputs[2]).toBeDisabled();
  });

  it('initializes customThemeColors when Custom is selected', async () => {
    const setCustomThemeColors = vi.fn();
    useSettingsStore.setState({
      setCustomThemeColors,
      themeSetManually: true,
      theme: { mode: 'light', desktop: '', taskbar: '', window: '', accent: '' },
    });

    render(<AppearanceSettings />, { wrapper });

    fireEvent.click(screen.getByRole('radio', { name: 'common:theme.custom' }));

    await vi.waitFor(() => {
      expect(setCustomThemeColors).toHaveBeenCalledWith({
        taskbar: '#339af0',
        window: '#ffffff',
        accent: '#339af0',
      });
    });
  });

  it('updates customThemeColors when color is changed', () => {
    useSettingsStore.setState({
      customThemeColors: {
        taskbar: '#339af0',
        window: '#ffffff',
        accent: '#339af0',
      },
    });

    const setCustomThemeColors = vi.fn();
    useSettingsStore.setState({ setCustomThemeColors });

    render(<AppearanceSettings />, { wrapper });

    const taskbarInputs = screen.getAllByPlaceholderText('Custom color');
    const taskbarInput = taskbarInputs[0];

    fireEvent.change(taskbarInput, { target: { value: '#ff0000' } });

    expect(setCustomThemeColors).toHaveBeenCalledWith({
      taskbar: '#ff0000',
      window: '#ffffff',
      accent: '#339af0',
    });
  });

  it('selects Custom when customThemeColors is set', () => {
    useSettingsStore.setState({
      customThemeColors: {
        taskbar: '#ff0000',
        window: '#00ff00',
        accent: '#0000ff',
      },
    });

    render(<AppearanceSettings />, { wrapper });

    expect(screen.getByRole('radio', { name: 'common:theme.custom' })).toBeChecked();
    expect(screen.getByText('settings:appearance.taskbar')).toBeInTheDocument();
  });

  describe('animationDuration slider', () => {
    it('renders the animation duration slider', () => {
      render(<AppearanceSettings />, { wrapper });
      expect(screen.getByText('settings:appearance.animationDuration')).toBeInTheDocument();
    });

    it('shows current animation duration value', () => {
      render(<AppearanceSettings />, { wrapper });
      expect(screen.getByText('0.3s')).toBeInTheDocument();
    });

    it('updates animationDuration when slider changes', () => {
      render(<AppearanceSettings />, { wrapper });

      const sliders = screen.getAllByRole('slider');
      const animationSlider = sliders.find(
        s => s.getAttribute('aria-label') === 'Animation duration',
      );

      if (animationSlider) {
        fireEvent.change(animationSlider, { target: { value: 0.7 } });
        expect(useSettingsStore.getState().animationDuration).toBe(0.7);
      }
    });

    it('displays updated value after change', () => {
      useSettingsStore.getState().setAnimationDuration(0.5);
      render(<AppearanceSettings />, { wrapper });

      const valueTexts = screen.getAllByText('0.5s');
      expect(valueTexts.length).toBeGreaterThan(0);
    });
  });
});
