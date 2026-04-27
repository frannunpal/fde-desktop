import { type FC } from 'react';
import { Tooltip, ActionIcon } from '@mantine/core';
import { useTranslation } from 'react-i18next';

export interface SaveButtonProps {
  /** Whether there are unsaved changes */
  isDirty: boolean;
  /** Callback when save button is clicked */
  onSave: () => void;
  /** Whether save operation is in progress */
  loading?: boolean;
  /** Disable the button entirely */
  disabled?: boolean;
  /** Size of the button */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Show as icon only (default) or with text */
  variant?: 'icon' | 'text';
}

export const SaveButton: FC<SaveButtonProps> = ({
  isDirty,
  onSave,
  loading = false,
  disabled = false,
  size = 'md',
  variant = 'icon',
}) => {
  const { t } = useTranslation('common');

  const isDisabled = disabled || loading || (!isDirty && !loading);

  if (variant === 'text') {
    return (
      <button
        onClick={onSave}
        disabled={isDisabled}
        aria-label={t('actions.save')}
        style={{
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          opacity: isDisabled ? 0.5 : 1,
        }}
      >
        💾 {t('actions.save')}
      </button>
    );
  }

  return (
    <Tooltip label={t('actions.save')} position="bottom">
      <ActionIcon
        onClick={onSave}
        disabled={isDisabled}
        loading={loading}
        size={size}
        variant={isDirty ? 'filled' : 'light'}
        color={isDirty ? 'blue' : 'gray'}
        aria-label={t('actions.save')}
      >
        💾
      </ActionIcon>
    </Tooltip>
  );
};
