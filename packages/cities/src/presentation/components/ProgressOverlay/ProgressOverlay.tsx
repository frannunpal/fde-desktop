/**
 * ProgressOverlay - Loading overlay for generation progress
 *
 * Shows current generation phase and progress bar.
 *
 * @see ACTION_PLAN.md - Fase 9
 */

import { type FC } from 'react';
import { Stack, Text, Progress, Overlay, Box } from '@mantine/core';
import type { GenerationPhase } from '../../../application/interfaces/IMapGenerator';
import { GENERATION_PHASES } from '../../../domain/constants';

// ============================================================================
// Props
// ============================================================================

export interface ProgressOverlayProps {
  /** Current generation phase */
  phase: GenerationPhase;
  /** Progress value 0-1 */
  progress: number;
  /** Optional: show cancel button */
  onCancel?: () => void;
}

// ============================================================================
// Component
// ============================================================================

/**
 * Overlay showing generation progress.
 */
export const ProgressOverlay: FC<ProgressOverlayProps> = ({ phase, progress, onCancel }) => {
  const phaseInfo = GENERATION_PHASES[phase];
  const label = phaseInfo?.label ?? phase;
  const percentage = Math.round(progress * 100);

  return (
    <Overlay fixed color="#000" backgroundOpacity={0.7} zIndex={1000} center>
      <Box style={{ maxWidth: 400, width: '90%' }}>
        <Stack align="center" gap="md">
          {/* Phase label */}
          <Text size="lg" fw={500} c="white">
            {label}
          </Text>

          {/* Progress bar */}
          <Progress
            value={percentage}
            w="100%"
            size="lg"
            radius="md"
            animated={progress < 1}
            color={progress >= 1 ? 'green' : 'blue'}
          />

          {/* Percentage */}
          <Text size="sm" c="gray.4">
            {percentage}%
          </Text>

          {/* Cancel button (optional) */}
          {onCancel && progress < 1 && (
            <Text size="sm" c="gray.5" style={{ cursor: 'pointer' }} onClick={onCancel}>
              Click to cancel
            </Text>
          )}
        </Stack>
      </Box>
    </Overlay>
  );
};
