// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

vi.stubGlobal('localStorage', createLocalStorageMock());

const { default: DeviceInfoApp } = await import('./DeviceInfoApp');
const { useDesktopStore } = await import('@presentation/Store/desktopStore');

vi.mock('@presentation/Hooks/useDeviceDetection', () => ({
  useDeviceDetection: () => ({
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isPortrait: false,
    shouldShowWarning: false,
    screenWidth: 1024,
    screenHeight: 768,
  }),
}));

vi.mock('@presentation/Hooks/useAdaptiveDimensions', () => ({
  useAdaptiveDimensions: () => ({
    defaultWidth: 800,
    defaultHeight: 600,
    minWidth: 640,
    minHeight: 480,
  }),
}));

describe('DeviceInfoApp', () => {
  beforeEach(() => {
    useDesktopStore.setState({ viewportWidth: 1024, viewportHeight: 768 });
  });

  it('renders device information', () => {
    const win = createMockWindowEntity({ title: 'Device Info', content: 'device-info' });
    const mockNotifyReady = vi.fn();

    render(<DeviceInfoApp window={win} notifyReady={mockNotifyReady} />, { wrapper });

    expect(screen.getByText('Device Detection')).toBeInTheDocument();
    expect(screen.getByText('isMobile:')).toBeInTheDocument();
    expect(screen.getByText('isDesktop:')).toBeInTheDocument();
    expect(screen.getByText('isTablet:')).toBeInTheDocument();
    expect(screen.getByText('isPortrait:')).toBeInTheDocument();
    expect(screen.getByText('shouldShowWarning:')).toBeInTheDocument();
  });

  it('calls notifyReady on mount', () => {
    const win = createMockWindowEntity({ title: 'Device Info', content: 'device-info' });
    const mockNotifyReady = vi.fn();

    render(<DeviceInfoApp window={win} notifyReady={mockNotifyReady} />, { wrapper });

    expect(mockNotifyReady).toHaveBeenCalledWith({});
  });

  it('displays viewport dimensions from store', () => {
    const win = createMockWindowEntity({ title: 'Device Info', content: 'device-info' });
    const mockNotifyReady = vi.fn();

    render(<DeviceInfoApp window={win} notifyReady={mockNotifyReady} />, { wrapper });

    expect(screen.getByText('viewportWidth:')).toBeInTheDocument();
    expect(screen.getByText('viewportHeight:')).toBeInTheDocument();
    expect(screen.getByText('defaultWidth:')).toBeInTheDocument();
    expect(screen.getByText('defaultHeight:')).toBeInTheDocument();
    expect(screen.getByText('minWidth:')).toBeInTheDocument();
    expect(screen.getByText('minHeight:')).toBeInTheDocument();
  });
});
