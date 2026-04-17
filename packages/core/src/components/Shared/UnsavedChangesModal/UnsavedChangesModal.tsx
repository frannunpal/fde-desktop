import { type FC, memo } from 'react';
import { Button, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import classes from './UnsavedChangesModal.module.css';

export interface UnsavedChangesModalProps {
  opened: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onSave: () => void;
}

const UnsavedChangesModalComponent: FC<UnsavedChangesModalProps> = ({
  opened,
  onCancel,
  onDiscard,
  onSave,
}) => {
  const { t } = useTranslation('window');

  if (!opened) return null;

  return (
    <div
      className={classes.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={t('unsavedModal.title')}
    >
      <div className={classes.panel}>
        <Text fw={600} size="md">
          {t('unsavedModal.title')}
        </Text>
        <Text size="sm" c="dimmed" className={classes.message}>
          {t('unsavedModal.message')}
        </Text>
        <div className={classes.actions}>
          <Button variant="default" onClick={onCancel}>
            {t('unsavedModal.cancel')}
          </Button>
          <Button variant="default" color="red" onClick={onDiscard}>
            {t('unsavedModal.dontSave')}
          </Button>
          <Button onClick={onSave}>
            {t('unsavedModal.save')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const UnsavedChangesModal = memo(UnsavedChangesModalComponent);
export default UnsavedChangesModal;
