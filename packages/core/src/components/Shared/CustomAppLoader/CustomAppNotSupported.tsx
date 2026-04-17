import { type FC } from 'react';
import { Center, Stack, Text } from '@mantine/core';
import { useFcIconElement } from '../../../hooks/useDynamicIcon';

export interface CustomAppNotSupportedProps {
  appId: string;
}

export const CustomAppNotSupported: FC<CustomAppNotSupportedProps> = ({ appId }) => {
  const Icon = useFcIconElement('FcInfo', { size: 48 });

  return (
    <Center style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">
          {Icon}
        </Text>
        <Text size="lg" fw={700} ta="center">
          Custom Apps Not Available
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

export default CustomAppNotSupported;
