import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { BuildingInfo } from './BuildingInfo';
import type { Building } from '../../../Domain/Entities';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const renderWithMantine = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

function makeBuilding(overrides: Partial<Building> = {}): Building {
  return {
    id: 'b-001',
    footprint: [],
    height: 30,
    roofType: 'flat',
    attributes: {
      residents: 42,
      manager: 'John Smith',
      ipAddress: '192.168.1.1',
      securityLevel: 'medium',
      accessCode: 'ABC123',
      neighborhoodId: 'downtown',
    },
    ...overrides,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('BuildingInfo', () => {
  describe('full (non-compact) mode', () => {
    it('should display the building height', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding({ height: 45 })} />);

      // Assert
      expect(screen.getByText(/45/)).toBeTruthy();
    });

    it('should display the roof type', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding({ roofType: 'pyramid' })} />);

      // Assert
      expect(screen.getByText('pyramid')).toBeTruthy();
    });

    it('should display all attribute keys as formatted labels', () => {
      // Arrange
      const building = makeBuilding();

      // Act
      renderWithMantine(<BuildingInfo building={building} />);

      // Assert — camelCase converted to Title Case
      expect(screen.getByText(/Residents/)).toBeTruthy();
      expect(screen.getByText(/Manager/)).toBeTruthy();
      expect(screen.getByText(/Ip Address/i)).toBeTruthy();
      expect(screen.getByText(/Security Level/i)).toBeTruthy();
      expect(screen.getByText(/Access Code/i)).toBeTruthy();
      expect(screen.getByText(/Neighborhood Id/i)).toBeTruthy();
    });

    it('should display the attribute values', () => {
      // Arrange
      const building = makeBuilding();

      // Act
      renderWithMantine(<BuildingInfo building={building} />);

      // Assert
      expect(screen.getByText('42')).toBeTruthy();
      expect(screen.getByText('John Smith')).toBeTruthy();
      expect(screen.getByText('192.168.1.1')).toBeTruthy();
    });

    it('should render Height and Roof labels', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding()} />);

      // Assert
      expect(screen.getByText('Height:')).toBeTruthy();
      expect(screen.getByText('Roof:')).toBeTruthy();
    });

    it('should render the Attributes section heading', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding()} />);

      // Assert
      expect(screen.getByText('Attributes')).toBeTruthy();
    });
  });

  describe('compact mode', () => {
    it('should display the height badge in compact mode', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding({ height: 20 })} compact />);

      // Assert
      expect(screen.getByText(/20/)).toBeTruthy();
    });

    it('should display the roofType badge in compact mode', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding({ roofType: 'gabled' })} compact />);

      // Assert
      expect(screen.getByText('gabled')).toBeTruthy();
    });

    it('should NOT render the Attributes section in compact mode', () => {
      // Arrange & Act
      renderWithMantine(<BuildingInfo building={makeBuilding()} compact />);

      // Assert
      expect(screen.queryByText('Attributes')).toBeNull();
    });
  });

  describe('formatKey helper', () => {
    it('should convert single camelCase attribute keys to readable labels', () => {
      // Arrange
      const building = makeBuilding({
        attributes: {
          residents: 5,
          manager: 'Jane',
          ipAddress: '10.0.0.1',
          securityLevel: 'high',
          accessCode: 'XYZ',
          neighborhoodId: 'suburbs',
          myCustomKey: 'value',
        } as Building['attributes'],
      });

      // Act
      renderWithMantine(<BuildingInfo building={building} />);

      // Assert
      expect(screen.getByText(/My Custom Key/i)).toBeTruthy();
    });
  });
});
