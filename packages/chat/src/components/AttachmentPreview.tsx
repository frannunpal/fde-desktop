import { type FC, useCallback } from 'react';
import { Image, Text, Group, Paper, ActionIcon } from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useTranslation } from 'react-i18next';
import type { ChatAttachment } from '../Types';
import classes from './AttachmentPreview.module.css';

interface AttachmentPreviewProps {
  attachment: ChatAttachment;
  onClick?: () => void;
  showRemove?: boolean;
  onRemove?: () => void;
}

const AttachmentPreview: FC<AttachmentPreviewProps> = ({
  attachment,
  onClick,
  showRemove = false,
  onRemove,
}) => {
  const { t } = useTranslation('common');
  const FileIcon = useFiIconElement('FiFile', { size: 24 });
  const XIcon = useFiIconElement('FiX', { size: 12 });
  const isImage = attachment.type === 'image' || attachment.mimeType?.startsWith('image/');

  const handleRemoveClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onRemove?.();
    },
    [onRemove],
  );

  return (
    <Paper
      className={classes.attachment}
      onClick={onClick}
      data-testid={`attachment-${attachment.id}`}
    >
      {isImage && attachment.thumbnailUrl ? (
        <Image
          src={attachment.thumbnailUrl}
          width={120}
          height={80}
          fit="cover"
          radius="sm"
          alt={attachment.name}
        />
      ) : (
        <Group gap="xs" align="center" className={classes.fileIcon}>
          {FileIcon}
          <div className={classes.fileInfo}>
            <Text size="sm" lineClamp={1}>
              {attachment.name}
            </Text>
            {attachment.size && (
              <Text size="xs" c="dimmed">
                {formatSize(attachment.size)}
              </Text>
            )}
          </div>
        </Group>
      )}

      {showRemove && (
        <ActionIcon
          size="xs"
          variant="filled"
          color="red"
          className={classes.removeButton}
          onClick={handleRemoveClick}
          aria-label={t('common:chat.removeAttachment')}
        >
          {XIcon}
        </ActionIcon>
      )}
    </Paper>
  );
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export { AttachmentPreview };
