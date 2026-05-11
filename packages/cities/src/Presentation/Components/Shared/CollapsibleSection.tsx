/**
 * CollapsibleSection - A reusable collapsible section component
 *
 * Uses Mantine Collapse component with chevron icons.
 */

import { type FC, useState, type ReactNode } from 'react';
import { Collapse, ActionIcon, Group, Text, Box } from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';

interface CollapsibleSectionProps {
  title: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

export const CollapsibleSection: FC<CollapsibleSectionProps> = ({
  title,
  icon,
  defaultOpen = false,
  children,
}) => {
  const [opened, setOpened] = useState(defaultOpen);

  const ChevronDownIcon = useFiIconElement('FiChevronDown', { size: 16 });
  const ChevronRightIcon = useFiIconElement('FiChevronRight', { size: 16 });

  return (
    <Box>
      <Group gap="xs" onClick={() => setOpened(!opened)} style={{ cursor: 'pointer' }}>
        <ActionIcon variant="subtle" size="xs">
          {opened ? ChevronDownIcon : ChevronRightIcon}
        </ActionIcon>
        {icon}
        <Text size="sm" fw={500}>
          {title}
        </Text>
      </Group>
      <Collapse expanded={opened}>
        <Box pl="lg" pt="xs">
          {children}
        </Box>
      </Collapse>
    </Box>
  );
};
