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

    it('should show a reset action button (Tooltip wrapping ActionIcon)', () => {
      // Arrange & Act
      renderWithMantine(<LocationControls />);

      // Assert — Tooltip label text is in the DOM for Mantine
      expect(screen.getByText('Reset to derived from seed')).toBeTruthy();
    });

    it('should call resetGeoCoordinates when reset button is clicked', () => {
      // Arrange
      renderWithMantine(<LocationControls />);

      // The reset button is the ActionIcon inside the Tooltip — query by its SVG role
      // getByText asserts the element exists — tooltip label is in the DOM
      screen.getByText('Reset to derived from seed');
      // The parent of the tooltip label contains the ActionIcon — click the first button in the section
      const buttons = screen.getAllByRole('button');
      const resetBtn = buttons[buttons.length - 1]; // Last button is the reset icon

      // Act
      fireEvent.click(resetBtn);

      // Assert
      expect(resetGeoCoordinates).toHaveBeenCalledOnce();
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
