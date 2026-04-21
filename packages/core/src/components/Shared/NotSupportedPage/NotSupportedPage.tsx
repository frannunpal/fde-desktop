import { type FC } from 'react';
import { Center, Stack, Text } from '@mantine/core';
import { useFcIconElement } from '../../../hooks/useDynamicIcon';

export interface NotSupportedPageProps {
  testId: string;
  icon?: string;
  title: string;
  messages: string[];
}

export const NotSupportedPage: FC<NotSupportedPageProps> = ({
  testId,
  icon = 'FcInfo',
  title,
  messages,
}) => {
  const Icon = useFcIconElement(icon, { size: 48 });

  return (
    <Center data-testid={testId} style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">{Icon}</Text>
        <Text size="lg" fw={700} ta="center">
          {title}
        </Text>
        {messages.map((msg, i) => (
          <Text key={i} size="sm" c="dimmed" ta="center">
            {msg}
          </Text>
        ))}
      </Stack>
    </Center>
  );
};

export default NotSupportedPage;
