import { type FC, useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Textarea, ActionIcon, Group, FileButton, Button, Stack } from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useTranslation } from 'react-i18next';
import { AttachmentPreview } from './AttachmentPreview';
import { StoryChoices } from './StoryChoices';
import type { ChatAttachment, StoryChoice, ChatActionButton } from '../Types';
import classes from './ChatInput.module.css';

interface ChatInputProps {
  onSend: (content: string, attachments?: File[]) => void | Promise<void>;
  placeholder: string;
  disabled: boolean;
  allowAttachments: boolean;
  acceptedFileTypes?: string[];
  maxAttachmentSize?: number;
  pendingAttachments: File[];
  onAttachmentSelect: (files: File[]) => void;
  onRemoveAttachment: (index: number) => void;
  // Story mode props
  mode?: 'chat' | 'story';
  storyChoices?: StoryChoice[];
  onStoryChoice?: (choiceId: string) => void;
  canContinueStory?: boolean;
  onStoryContinue?: () => void;
  // Action buttons props
  actionButtons?: ChatActionButton[];
}

function getFileType(mimeType: string): ChatAttachment['type'] {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.startsWith('video/')) return 'video';
  return 'file';
}

// Singleton to manage object URLs outside of render cycle
const objectUrlManager = {
  urls: new Map<string, string>(),

  getUrl(file: File): string {
    let url = this.urls.get(file.name);
    if (!url) {
      url = URL.createObjectURL(file);
      this.urls.set(file.name, url);
    }
    return url;
  },

  cleanup(currentFiles: File[]) {
    const currentKeys = new Set(currentFiles.map(f => f.name));
    this.urls.forEach((url, name) => {
      if (!currentKeys.has(name)) {
        URL.revokeObjectURL(url);
        this.urls.delete(name);
      }
    });
  },

  cleanupAll() {
    this.urls.forEach(url => URL.revokeObjectURL(url));
    this.urls.clear();
  },
};

const ChatInput: FC<ChatInputProps> = ({
  onSend,
  placeholder,
  disabled,
  allowAttachments,
  acceptedFileTypes,
  maxAttachmentSize = 10 * 1024 * 1024,
  pendingAttachments,
  onAttachmentSelect,
  onRemoveAttachment,
  // Story mode props
  mode,
  storyChoices,
  onStoryChoice,
  canContinueStory,
  onStoryContinue,
  // Action buttons props
  actionButtons,
}) => {
  const { t } = useTranslation('common');
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const PaperclipIcon = useFiIconElement('FiPaperclip', { size: 18 });
  const SendIcon = useFiIconElement('FiSend', { size: 18 });

  const canSend = (value.trim() || pendingAttachments.length > 0) && !disabled;

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if ((trimmed || pendingAttachments.length > 0) && !disabled) {
      onSend(trimmed, pendingAttachments.length > 0 ? pendingAttachments : undefined);
      setValue('');
    }
  }, [value, disabled, onSend, pendingAttachments]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const handleFileSelect = useCallback(
    (files: File[] | null) => {
      if (!files) return;
      const validFiles = files.filter(file => {
        if (file.size > maxAttachmentSize) {
          console.warn(`File ${file.name} exceeds max size`);
          return false;
        }
        return true;
      });
      onAttachmentSelect(validFiles);
    },
    [maxAttachmentSize, onAttachmentSelect],
  );

  // Cleanup URLs when attachments change (synchronous in effect is OK for cleanup)
  useEffect(() => {
    objectUrlManager.cleanup(pendingAttachments);
  }, [pendingAttachments]);

  // Cleanup all URLs on unmount
  useEffect(() => {
    return () => {
      objectUrlManager.cleanupAll();
    };
  }, []);

  // Derive attachment previews - getUrl is idempotent and caches URLs
  const attachmentPreviews = useMemo(() => {
    return pendingAttachments.map((file, index) => ({
      file,
      attachment: {
        id: `pending-${index}`,
        type: getFileType(file.type),
        name: file.name,
        url: objectUrlManager.getUrl(file),
        size: file.size,
        mimeType: file.type,
      } satisfies ChatAttachment,
    }));
  }, [pendingAttachments]);

  // If in story mode with choices, show StoryChoices component
  if (mode === 'story' && storyChoices && storyChoices.length > 0 && onStoryChoice) {
    return (
      <StoryChoices
        choices={storyChoices}
        onSelect={onStoryChoice}
        disabled={disabled}
        canContinue={canContinueStory}
        onContinue={onStoryContinue}
      />
    );
  }

  // If actionButtons are provided, render them instead of or alongside the input
  if (actionButtons && actionButtons.length > 0) {
    return (
      <div className={classes.root}>
        <Stack gap="xs" className={classes.actionButtons}>
          {actionButtons.map(button => (
            <Button
              key={button.id}
              variant={button.variant || 'light'}
              color={button.color}
              fullWidth
              onClick={button.onClick}
              disabled={disabled || button.disabled}
              leftSection={button.icon}
              className={classes.actionButton}
            >
              {button.label}
            </Button>
          ))}
        </Stack>
      </div>
    );
  }

  return (
    <div className={classes.root}>
      {attachmentPreviews.length > 0 && (
        <div className={classes.attachments}>
          {attachmentPreviews.map(({ attachment }, index) => (
            <AttachmentPreview
              key={attachment.id}
              attachment={attachment}
              showRemove
              onRemove={() => onRemoveAttachment(index)}
            />
          ))}
        </div>
      )}

      <Group gap="xs" className={classes.input} data-testid="chat-input">
        {allowAttachments && (
          <FileButton
            accept={acceptedFileTypes?.join(',') || '*'}
            multiple
            onChange={handleFileSelect}
            disabled={disabled}
          >
            {props => (
              <ActionIcon
                {...props}
                variant="subtle"
                size="lg"
                className={classes.attachButton}
                data-testid="attach-button"
                aria-label={t('common:chat.attachFile')}
              >
                {PaperclipIcon}
              </ActionIcon>
            )}
          </FileButton>
        )}

        <Textarea
          ref={textareaRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className={classes.textInput}
          autosize
          minRows={1}
          maxRows={4}
        />

        <ActionIcon
          onClick={handleSend}
          disabled={!canSend}
          variant="filled"
          size="lg"
          className={classes.sendButton}
          data-testid="send-button"
          aria-label={t('common:chat.sendMessage')}
        >
          {SendIcon}
        </ActionIcon>
      </Group>
    </div>
  );
};

export { ChatInput };
