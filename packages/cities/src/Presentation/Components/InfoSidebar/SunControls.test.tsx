import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { SunControls } from './SunControls';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// ─── Mock store ───────────────────────────────────────────────────────────────

vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: vi.fn(),
}));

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

describe('SunControls', () => {
  const setSunAngle = vi.fn();
  const setSunElevation = vi.fn();

  const mockStore = {
    sunAngle: 135,
    sunElevation: 45,
    setSunAngle,
    setSunElevation,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector: (state: typeof mockStore) => unknown) => selector(mockStore),
    );
  });

  it('should render the "Sun & Shadows" section title', () => {
    // Arrange & Act
    renderWithMantine(<SunControls />);

    // Assert
    expect(screen.getByText('Sun & Shadows')).toBeTruthy();
  });

  it('should display current azimuth value formatted with direction', () => {
    // Arrange — 135° → SE
    renderWithMantine(<SunControls />);

    // Assert
    expect(screen.getByText(/135.*SE/)).toBeTruthy();
  });

  it('should display current elevation value rounded', () => {
    // Arrange & Act
    renderWithMantine(<SunControls />);

    // Assert
    expect(screen.getByText(/45°/)).toBeTruthy();
  });

  it('should display Azimuth and Elevation labels', () => {
    // Arrange & Act
    renderWithMantine(<SunControls />);

    // Assert
    expect(screen.getByText('Azimuth')).toBeTruthy();
    expect(screen.getByText('Elevation')).toBeTruthy();
  });

  it('should render preset buttons (Morning, Noon, Afternoon, Evening)', () => {
    // Arrange & Act
    renderWithMantine(<SunControls />);

    // Assert — presets are rendered as ActionIcons with title
    expect(screen.getByTitle('Morning')).toBeTruthy();
    expect(screen.getByTitle('Noon')).toBeTruthy();
    expect(screen.getByTitle('Afternoon')).toBeTruthy();
    expect(screen.getByTitle('Evening')).toBeTruthy();
  });

  it('should call setSunAngle and setSunElevation when Morning preset is clicked', () => {
    // Arrange
    renderWithMantine(<SunControls />);
    const morningBtn = screen.getByTitle('Morning');

    // Act
    fireEvent.click(morningBtn);

    // Assert
    expect(setSunAngle).toHaveBeenCalledWith(45);
    expect(setSunElevation).toHaveBeenCalledWith(30);
  });

  it('should call setSunAngle and setSunElevation when Noon preset is clicked', () => {
    // Arrange
    renderWithMantine(<SunControls />);

    // Act
    fireEvent.click(screen.getByTitle('Noon'));

    // Assert
    expect(setSunAngle).toHaveBeenCalledWith(135);
    expect(setSunElevation).toHaveBeenCalledWith(60);
  });

  it('should call setSunAngle and setSunElevation when Afternoon preset is clicked', () => {
    // Arrange
    renderWithMantine(<SunControls />);

    // Act
    fireEvent.click(screen.getByTitle('Afternoon'));

    // Assert
    expect(setSunAngle).toHaveBeenCalledWith(225);
    expect(setSunElevation).toHaveBeenCalledWith(45);
  });

  it('should call setSunAngle and setSunElevation when Evening preset is clicked', () => {
    // Arrange
    renderWithMantine(<SunControls />);

    // Act
    fireEvent.click(screen.getByTitle('Evening'));

    // Assert
    expect(setSunAngle).toHaveBeenCalledWith(315);
    expect(setSunElevation).toHaveBeenCalledWith(15);
  });

  describe('formatAngle helper', () => {
    it.each([
      [0, 'N'],
      [45, 'NE'],
      [90, 'E'],
      [135, 'SE'],
      [180, 'S'],
      [225, 'SW'],
      [270, 'W'],
      [315, 'NW'],
    ])('angle %d° should display direction %s', (angle, direction) => {
      // Arrange
      (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (selector: (state: typeof mockStore) => unknown) =>
          selector({ ...mockStore, sunAngle: angle }),
      );

      // Act
      renderWithMantine(<SunControls />);

      // Assert
      expect(screen.getByText(new RegExp(`${angle}.*${direction}`))).toBeTruthy();
    });
  });
});
