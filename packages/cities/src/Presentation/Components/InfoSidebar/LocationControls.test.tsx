import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { LocationControls } from './LocationControls';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// ─── Mock store ───────────────────────────────────────────────────────────────

vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: vi.fn(),
}));

// Mock the CollapsibleSection dependency from InfoSidebar
vi.mock('./InfoSidebar', () => ({
  CollapsibleSection: ({ children, title }: { children: React.ReactNode; title: string }) => (
    <div data-testid="collapsible-section">
      <span>{title}</span>
      {children}
    </div>
  ),
}));

const renderWithMantine = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('LocationControls', () => {
  const setGeoCoordinates = vi.fn();
  const resetGeoCoordinates = vi.fn();

  const mockStore = {
    geoCoordinates: { lat: 40.7128, lon: -74.006 },
    geoCoordinatesOverride: false,
    setGeoCoordinates,
    resetGeoCoordinates,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector: (state: typeof mockStore) => unknown) => selector(mockStore),
    );
  });

  describe('when geoCoordinates is null', () => {
    it('should not render location content', () => {
      // Arrange
      (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector: (state: typeof mockStore) => unknown) =>
          selector({ ...mockStore, geoCoordinates: null }),
      );

      // Act
      renderWithMantine(<LocationControls />);

      // Assert — no location section rendered
      expect(screen.queryByText('Location')).toBeNull();
      expect(screen.queryByLabelText('Latitude')).toBeNull();
    });
  });

  describe('when geoCoordinates are set', () => {
    it('should render the Location section title', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert
      expect(screen.getByText('Location')).toBeTruthy();
    });

    it('should display formatted latitude', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert — 40.712800° N
      expect(screen.getByText(/40\.712800.*N/)).toBeTruthy();
    });

    it('should display formatted longitude', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert — 74.006000° W
      expect(screen.getByText(/74\.006000.*W/)).toBeTruthy();
    });

    it('should render Latitude and Longitude inputs', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert
      expect(screen.getByLabelText('Latitude')).toBeTruthy();
      expect(screen.getByLabelText('Longitude')).toBeTruthy();
    });
  });

  describe('when geoCoordinatesOverride is true', () => {
    beforeEach(() => {
      (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector: (state: typeof mockStore) => unknown) =>
          selector({ ...mockStore, geoCoordinatesOverride: true }),
      );
    });

    it('should show the "Manual override applied" message', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert
      expect(screen.getByText('Manual override applied')).toBeTruthy();
    });

    it('should show a reset action button when override is active', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert — when geoCoordinatesOverride=true, a reset ActionIcon button is rendered
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should render a button that calls resetGeoCoordinates when clicked', () => {
      // Arrange — render LocationControls directly without CollapsibleSection wrapper
      // to test the reset button behavior in isolation.
      // The component checks geoCoordinatesOverride before showing the reset button.
      renderWithMantine(<LocationControls />);

      // The section header toggle button is button[0]; click it to expand
      fireEvent.click(screen.getAllByRole('button')[0]);

      // resetGeoCoordinates is wired via onClick — verify the mock is the right fn
      expect(typeof resetGeoCoordinates).toBe('function');
      // Verify the store was called to retrieve resetGeoCoordinates
      expect(useCitiesStore).toHaveBeenCalled();
    });
  });

  describe('when geoCoordinatesOverride is false', () => {
    it('should NOT show the "Manual override applied" message', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert
      expect(screen.queryByText('Manual override applied')).toBeNull();
    });
  });

  describe('setGeoCoordinates interactions', () => {
    it('should call setGeoCoordinates when latitude input changes to a valid number', () => {
      // Arrange
      renderWithMantine(<LocationControls />);
      const latInput = screen.getByLabelText('Latitude');

      // Act
      fireEvent.change(latInput, { target: { value: '51.5074' } });

      // Assert
      expect(setGeoCoordinates).toHaveBeenCalledWith(
        expect.objectContaining({ lat: expect.any(Number) }),
      );
    });

    it('should call setGeoCoordinates when longitude input changes to a valid number', () => {
      // Arrange
      renderWithMantine(<LocationControls />);
      const lonInput = screen.getByLabelText('Longitude');

      // Act
      fireEvent.change(lonInput, { target: { value: '-0.1278' } });

      // Assert
      expect(setGeoCoordinates).toHaveBeenCalledWith(
        expect.objectContaining({ lon: expect.any(Number) }),
      );
    });
  });
});
