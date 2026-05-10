import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { ProgressOverlay } from './ProgressOverlay';
import type { GenerationPhase } from '../../../Application/Ports/IMapGenerator';

const renderWithMantine = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

describe('ProgressOverlay', () => {
  describe('phase label', () => {
    it('should display the human-readable label for a known phase', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="buildings" progress={0.85} />);

      // Assert
      expect(screen.getByText('Creating buildings...')).toBeTruthy();
    });

    it('should display the raw phase key when phase has no GENERATION_PHASES entry', () => {
      // Arrange & Act
      renderWithMantine(
        <ProgressOverlay phase={'unknown-phase' as GenerationPhase} progress={0.5} />,
      );

      // Assert — fallback to raw key
      expect(screen.getByText('unknown-phase')).toBeTruthy();
    });

    it('should display "Complete!" for the complete phase', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="complete" progress={1} />);

      // Assert
      expect(screen.getByText('Complete!')).toBeTruthy();
    });

    it('should display "Initializing..." for the initializing phase', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="initializing" progress={0} />);

      // Assert
      expect(screen.getByText('Initializing...')).toBeTruthy();
    });
  });

  describe('percentage display', () => {
    it('should display 0% when progress=0', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="initializing" progress={0} />);

      // Assert
      expect(screen.getByText('0%')).toBeTruthy();
    });

    it('should display 50% when progress=0.5', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="buildings" progress={0.5} />);

      // Assert
      expect(screen.getByText('50%')).toBeTruthy();
    });

    it('should display 100% when progress=1', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="complete" progress={1} />);

      // Assert
      expect(screen.getByText('100%')).toBeTruthy();
    });

    it('should round to integer percentage', () => {
      // Arrange — 0.337 → 34%
      renderWithMantine(<ProgressOverlay phase="major-roads" progress={0.337} />);

      // Assert
      expect(screen.getByText('34%')).toBeTruthy();
    });
  });

  describe('cancel button', () => {
    it('should NOT show cancel text when onCancel is not provided', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="buildings" progress={0.5} />);

      // Assert
      expect(screen.queryByText('Click to cancel')).toBeNull();
    });

    it('should show cancel text when onCancel is provided and progress < 1', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="buildings" progress={0.5} onCancel={vi.fn()} />);

      // Assert
      expect(screen.getByText('Click to cancel')).toBeTruthy();
    });

    it('should NOT show cancel text when progress >= 1 even if onCancel is provided', () => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase="complete" progress={1} onCancel={vi.fn()} />);

      // Assert
      expect(screen.queryByText('Click to cancel')).toBeNull();
    });

    it('should call onCancel when cancel text is clicked', () => {
      // Arrange
      const onCancel = vi.fn();
      renderWithMantine(<ProgressOverlay phase="buildings" progress={0.5} onCancel={onCancel} />);

      // Act
      fireEvent.click(screen.getByText('Click to cancel'));

      // Assert
      expect(onCancel).toHaveBeenCalledOnce();
    });
  });

  describe('progress phases', () => {
    it.each([
      ['tensor-field', 'Creating tensor field...'],
      ['coastline', 'Generating coastline...'],
      ['river', 'Generating river...'],
      ['main-roads', 'Tracing main roads...'],
      ['major-roads', 'Tracing major roads...'],
      ['big-parks', 'Creating big parks...'],
      ['minor-roads', 'Tracing minor roads...'],
      ['small-parks', 'Creating small parks...'],
      ['intersections', 'Finding intersections...'],
      ['blocks', 'Finding blocks...'],
      ['shrink', 'Shrinking lots...'],
      ['divide', 'Subdividing lots...'],
      ['buildings', 'Creating buildings...'],
      ['attributes', 'Assigning attributes...'],
      ['complete', 'Complete!'],
    ] as [GenerationPhase, string][])('phase "%s" shows label "%s"', (phase, label) => {
      // Arrange & Act
      renderWithMantine(<ProgressOverlay phase={phase} progress={0.5} />);

      // Assert
      expect(screen.getByText(label)).toBeTruthy();
    });
  });
});
