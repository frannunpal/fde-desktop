import { type FC } from 'react';
import { Center, Stack, Text } from '@mantine/core';
import { FcInfo } from 'react-icons/fc';

export interface DynamicAppNotSupportedProps {
  appId: string;
}

export const DynamicAppNotSupported: FC<DynamicAppNotSupportedProps> = ({ appId }) => {
  return (
    <Center style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">
          <FcInfo />
        </Text>
        <Text size="lg" fw={700} ta="center">
          Dynamic Apps Not Available
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          The app &quot;{appId}&quot; cannot be loaded because this environment does not currently
          allow creating your own apps.
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          Please refer to the &quot;Documentation&quot; folder to learn more about it.
        </Text>
      </Stack>
    </Center>
  );
};

export default DynamicAppNotSupported;
