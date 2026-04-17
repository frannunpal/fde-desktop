import { type FC } from 'react';
import { Center, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useFcIconElement } from '../../../hooks/useDynamicIcon';

export const CodeServerNotSupported: FC = () => {
  const { t } = useTranslation('apps');
  const Icon = useFcIconElement('FcInfo', { size: 48 });

  return (
    <Center data-testid="code-server-not-supported" style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">
          {Icon}
        </Text>
        <Text size="lg" fw={700} ta="center">
          {t('codeServer.notAvailable')}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {t('codeServer.notAvailableMessage')}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {t('codeServer.dockerRequired')}
        </Text>
      </Stack>
    </Center>
  );
};

export default CodeServerNotSupported;
