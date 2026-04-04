import type { FC, ReactNode } from 'react';
import { Stack, Text } from '@mantine/core';

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

const SettingsSection: FC<SettingsSectionProps> = ({ title, description, children }) => (
  <Stack gap="md" p="md">
    <Text fw={600} size="lg">
      {title}
    </Text>
    {description && (
      <Text size="sm" c="dimmed">
        {description}
      </Text>
    )}
    {children}
  </Stack>
);

export default SettingsSection;
