import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PortraitWarning from './PortraitWarning';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';

vi.mock('@presentation/Hooks/useDeviceDetection', () => ({
  useDeviceDetection: vi.fn(),
}));

import { useDeviceDetection } from '@presentation/Hooks/useDeviceDetection';

const mockUseDeviceDetection = vi.mocked(useDeviceDetection);

describe('PortraitWarning', () => {
  const mockOnDismiss = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders when shouldShowWarning is true and isPortrait is true', () => {
    mockUseDeviceDetection.mockReturnValue({
      isMobile: true,
      isTablet: false,
      isDesktop: false,
      isPortrait: true,
      shouldShowWarning: true,
      screenWidth: 500,
      screenHeight: 800,
    });

    render(<PortraitWarning onDismiss={mockOnDismiss} />, { wrapper });

    expect(screen.getByText('Turn your device')).toBeInTheDocument();
    expect(screen.getByText(/For a better experience/)).toBeInTheDocument();
  });

  it('does not render when shouldShowWarning is false', () => {
    mockUseDeviceDetection.mockReturnValue({
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isPortrait: false,
      shouldShowWarning: false,
      screenWidth: 1200,
      screenHeight: 800,
    });

    render(<PortraitWarning onDismiss={mockOnDismiss} />, { wrapper });

    expect(screen.queryByText('Turn your device')).not.toBeInTheDocument();
  });

  it('does not render when isPortrait is false even if shouldShowWarning is true', () => {
    mockUseDeviceDetection.mockReturnValue({
      isMobile: true,
      isTablet: false,
      isDesktop: false,
      isPortrait: false,
      shouldShowWarning: true,
      screenWidth: 800,
      screenHeight: 500,
    });

    render(<PortraitWarning onDismiss={mockOnDismiss} />, { wrapper });

    expect(screen.queryByText('Turn your device')).not.toBeInTheDocument();
  });

  it('calls onDismiss when "Continue vertically?" button is clicked', () => {
    mockUseDeviceDetection.mockReturnValue({
      isMobile: true,
      isTablet: false,
      isDesktop: false,
      isPortrait: true,
      shouldShowWarning: true,
      screenWidth: 500,
      screenHeight: 800,
    });

    render(<PortraitWarning onDismiss={mockOnDismiss} />, { wrapper });

    fireEvent.click(screen.getByText('Continue vertically?'));

    expect(mockOnDismiss).toHaveBeenCalled();
  });
});
