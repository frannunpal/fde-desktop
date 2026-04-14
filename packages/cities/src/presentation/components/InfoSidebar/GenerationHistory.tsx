/**
 * GenerationHistory - History of generated seeds
 *
 * Shows a list of past seeds with timestamps and allows re-generation.
 */

import { type FC } from 'react';
import { FaHistory, FaTimes, FaRedo } from 'react-icons/fa';
import { ActionIcon, Badge, Group, ScrollArea, Text } from '@mantine/core';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import type { GenerationHistoryEntry } from '../../../infrastructure/stores/citiesStore';
import { CollapsibleSection } from './InfoSidebar';

/**
 * Format relative time (e.g., "hace 5 min")
 */
function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `hace ${minutes} min`;
  if (hours < 24) return `hace ${hours}h`;
  return `hace ${days}d`;
}

/**
 * Truncate seed for display
 */
function truncateSeed(seed: string, maxLen: number = 12): string {
  if (seed.length <= maxLen) return seed;
  return seed.substring(0, maxLen - 3) + '...';
}

/**
 * Single history entry
 */
interface HistoryItemProps {
  entry: GenerationHistoryEntry;
  onRegenerate: (seed: string) => void;
}

const HistoryItem: FC<HistoryItemProps> = ({ entry, onRegenerate }) => {
  return (
    <Group justify="space-between" py={4} px={8} style={{ borderRadius: 4 }}>
      <Group gap={8}>
        <Text size="xs" ff="monospace">
          {truncateSeed(entry.seed)}
        </Text>
        {entry.derivedFromParams && (
          <Badge size="xs" color="violet" variant="light">
            params
          </Badge>
        )}
      </Group>
      <Group gap={4}>
        <Text size="xs" c="dimmed">
          {formatRelativeTime(entry.timestamp)}
        </Text>
        <ActionIcon
          size="xs"
          variant="subtle"
          onClick={() => onRegenerate(entry.seed)}
          title="Regenerate this seed"
        >
          <FaRedo />
        </ActionIcon>
      </Group>
    </Group>
  );
};

/**
 * GenerationHistory component
 */
export const GenerationHistory: FC = () => {
  const history = useCitiesStore(s => s.generationHistory);
  const seed = useCitiesStore(s => s.seed);
  const setSeed = useCitiesStore(s => s.setSeed);
  const clearHistory = useCitiesStore(s => s.clearHistory);

  // Get the regenerate callback from parent context
  // This component displays history; actual regeneration happens via onRegenerate
  const handleRegenerate = (historySeed: string) => {
    if (historySeed !== seed) {
      setSeed(historySeed);
      // Note: actual regeneration is triggered by the parent component
      // which watches the seed change
    }
  };

  if (history.length === 0) {
    return null;
  }

  return (
    <CollapsibleSection title="History" icon={<FaHistory />}>
      <ScrollArea.Autosize mah={200}>
        {history.map((entry) => (
          <HistoryItem
            key={`${entry.seed}-${entry.timestamp}`}
            entry={entry}
            onRegenerate={handleRegenerate}
          />
        ))}
      </ScrollArea.Autosize>
      <Group justify="flex-end" mt={4}>
        <ActionIcon
          size="xs"
          variant="subtle"
          color="red"
          onClick={clearHistory}
          title="Clear history"
        >
          <FaTimes />
        </ActionIcon>
      </Group>
    </CollapsibleSection>
  );
};