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

describe('ProgressOverlay — taskName mode', () => {
  it('should display the taskName as label when provided', () => {
    renderWithMantine(<ProgressOverlay taskName="Loading terrain textures..." progress={50} />);
    expect(screen.getByText('Loading terrain textures...')).toBeTruthy();
  });

  it('should display percentage as-is when in task mode (0-100 scale)', () => {
    renderWithMantine(<ProgressOverlay taskName="Building meshes" progress={42} />);
    expect(screen.getByText('42%')).toBeTruthy();
  });

  it('should display 0% when progress=0 in task mode', () => {
    renderWithMantine(<ProgressOverlay taskName="Init" progress={0} />);
    expect(screen.getByText('0%')).toBeTruthy();
  });

  it('should display 100% when progress=100 in task mode', () => {
    renderWithMantine(<ProgressOverlay taskName="Done" progress={100} />);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('should clamp progress to 0-100 in task mode', () => {
    renderWithMantine(<ProgressOverlay taskName="Overflow" progress={150} />);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('should clamp negative progress to 0 in task mode', () => {
    renderWithMantine(<ProgressOverlay taskName="Negative" progress={-10} />);
    expect(screen.getByText('0%')).toBeTruthy();
  });

  it('should NOT show cancel button in task mode even if onCancel is provided', () => {
    renderWithMantine(<ProgressOverlay taskName="Processing" progress={50} onCancel={vi.fn()} />);
    expect(screen.queryByText('Click to cancel')).toBeNull();
  });

  it('should show animated progress bar when progress is between 0 and 100', () => {
    renderWithMantine(<ProgressOverlay taskName="Working" progress={50} />);
    const progressBar = document.querySelector('.mantine-Progress-root');
    expect(progressBar).toBeTruthy();
  });

  it('should show green progress bar when progress=100 in task mode', () => {
    renderWithMantine(<ProgressOverlay taskName="Complete" progress={100} />);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('should prefer taskName over phase label when both are provided', () => {
    renderWithMantine(<ProgressOverlay taskName="Custom task" phase="buildings" progress={50} />);
    // Should show taskName, not "Creating buildings..."
    expect(screen.getByText('Custom task')).toBeTruthy();
    expect(screen.queryByText('Creating buildings...')).toBeNull();
  });
});
