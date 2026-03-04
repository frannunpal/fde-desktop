import { type FC, useState, useCallback } from 'react';
import { Stack, Text, Button, Group } from '@mantine/core';
import classes from '@presentation/Components/Shared/FilePickerApp/FilePickerApp.module.css';

const ResetSettings: FC = () => {
  const [modalOpen, setModalOpen] = useState(false);

  const handleOpenModal = useCallback(() => {
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const handleConfirmReset = useCallback(() => {
    localStorage.clear();
    window.location.reload();
  }, []);

  return (
    <>
      <Stack gap="md" p="md">
        <Text fw={600} size="lg">
          Reset to Default
        </Text>
        <Text size="sm" c="dimmed">
          Reset all settings and data to their default values. This action cannot be undone.
        </Text>
        <Button color="red" onClick={handleOpenModal} style={{ alignSelf: 'flex-start' }}>
          ⚠️ Reset app to defaults?
        </Button>
      </Stack>

      {modalOpen && (
        <div className={classes.overlay} role="dialog" aria-label="Confirm reset">
          <div className={classes.panel} style={{ height: 'auto', minHeight: 140, padding: 24 }}>
            <Stack gap="md">
              <Text fw={600} size="lg" ta="center">
                Are you sure?
              </Text>
              <Text size="sm" c="dimmed" ta="center">
                This will erase all your data and settings.
              </Text>
              <Group justify="center" gap="xs" mt="md">
                <Button variant="default" onClick={handleCloseModal}>
                  Please go back! 🙏
                </Button>
                <Button color="red" onClick={handleConfirmReset}>
                  Yes, burn everything! 🔥
                </Button>
              </Group>
            </Stack>
          </div>
        </div>
      )}
    </>
  );
};

export default ResetSettings;
