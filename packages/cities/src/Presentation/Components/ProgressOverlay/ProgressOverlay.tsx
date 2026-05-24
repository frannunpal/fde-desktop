/**
 * ProgressOverlay - Loading overlay for generation progress and loading queue tasks
 *
 * Two modes, both fullscreen:
 *   1. Generation mode (default) — label from GENERATION_PHASES[phase]
 *   2. Task mode (when taskName provided) — label from taskName
 *
 * @see ACTION_PLAN.md - Fase 9
 */

import { type FC } from 'react';
import { Stack, Text, Progress, Overlay, Box } from '@mantine/core';
import type { GenerationPhase } from '../../../Application/Ports/IMapGenerator';
import { GENERATION_PHASES } from '../../../Shared/Constants';

// ============================================================================
// Props
// ============================================================================

export interface ProgressOverlayProps {
  /** Current generation phase (generation mode) */
  phase?: GenerationPhase;
  /** Task name for loading queue mode (overrides phase label) */
  taskName?: string;
  /** Progress value: 0-1 for generation mode, 0-100 for task mode */
  progress: number;
  /** Optional: show cancel button (generation mode only) */
  onCancel?: () => void;
}

// ============================================================================
// Component
// ============================================================================

export const ProgressOverlay: FC<ProgressOverlayProps> = ({
  phase,
  taskName,
  progress,
  onCancel,
}) => {
  const isTaskMode = !!taskName;

  const label = isTaskMode ? taskName : phase ? (GENERATION_PHASES[phase]?.label ?? phase) : '';

  // Loading queue store uses 0-100, generation uses 0-1
  const percentage = isTaskMode
    ? Math.round(Math.min(100, Math.max(0, progress)))
    : Math.round(progress * 100);

  return (
    <Overlay fixed color="#000" backgroundOpacity={0.7} zIndex={1000} center>
      <Box style={{ maxWidth: 400, width: '90%' }}>
        <Stack align="center" gap="md">
          <Text size="lg" fw={500} c="white">
            {label}
          </Text>

          <Progress
            value={percentage}
            w="100%"
            size="lg"
            radius="md"
            animated={progress < (isTaskMode ? 100 : 1)}
            color={progress >= (isTaskMode ? 100 : 1) ? 'green' : 'blue'}
          />

          <Text size="sm" c="gray.4">
            {percentage}%
          </Text>

          {onCancel && progress < 1 && !isTaskMode && (
            <Text size="sm" c="gray.5" style={{ cursor: 'pointer' }} onClick={onCancel}>
              Click to cancel
            </Text>
          )}
        </Stack>
      </Box>
    </Overlay>
  );
};
