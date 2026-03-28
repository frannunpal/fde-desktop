import { type FC, useState, useCallback } from 'react';
import { Button, Group, Stack, Box, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import SettingsSection from '@presentation/Components/Shared/SettingsSection/SettingsSection';
import { clearBrowserData } from '@shared/Utils/clearBrowserData';
import { resetDockerWorkspace } from '@shared/Utils/resetDockerWorkspace';

const ResetSettings: FC = () => {
  const { t } = useTranslation('settings');
  const [modalOpen, setModalOpen] = useState(false);

  const handleOpenModal = useCallback(() => {
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const handleConfirmReset = useCallback(async () => {
    await resetDockerWorkspace();
    await clearBrowserData();
    window.location.reload();
  }, []);

  const handleKeepFiles = useCallback(async () => {
    await resetDockerWorkspace();
    await clearBrowserData({ keepIndexedDB: true });
    window.location.reload();
  }, []);

  return (
    <SettingsSection title={t('reset.title')} description={t('reset.description')}>
      <Button color="red" onClick={handleOpenModal} style={{ alignSelf: 'flex-start' }}>
        {t('reset.resetButton')}
      </Button>

      {modalOpen && (
        <Box
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          role="dialog"
          aria-label="Confirm reset"
        >
          <Box
            style={{
              background: 'var(--mantine-color-default)',
              borderRadius: 8,
              padding: 24,
              maxWidth: 400,
              width: '100%',
            }}
          >
            <Stack gap="md">
              <Text fw={600} size="lg" ta="center">
                {t('reset.modalTitle')}
              </Text>
              <Text size="sm" c="dimmed" ta="center">
                {t('reset.modalDescription')}
              </Text>
              <Group justify="center" gap="xs" mt="md">
                <Button variant="default" onClick={handleCloseModal}>
                  {t('reset.goBack')}
                </Button>
                <Button color="blue" onClick={handleKeepFiles}>
                  {t('reset.keepFiles')}
                </Button>
                <Button color="red" onClick={handleConfirmReset}>
                  {t('reset.burnEverything')}
                </Button>
              </Group>
            </Stack>
          </Box>
        </Box>
      )}
    </SettingsSection>
  );
};

export default ResetSettings;
