import { type FC, useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Textarea, ActionIcon, Group, FileButton } from '@mantine/core';
import { FiPaperclip, FiSend } from 'react-icons/fi';
import { AttachmentPreview } from './AttachmentPreview';
import type { ChatAttachment } from '../Types';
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
}) => {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  const handleRemoveAttachment = useCallback(
    (index: number) => {
      onRemoveAttachment(index);
    },
    [onRemoveAttachment],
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

  return (
    <div className={classes.root}>
      {attachmentPreviews.length > 0 && (
        <div className={classes.attachments}>
          {attachmentPreviews.map(({ attachment }, index) => (
            <AttachmentPreview
              key={attachment.id}
              attachment={attachment}
              showRemove
              onRemove={() => handleRemoveAttachment(index)}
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
                aria-label="Attach file"
              >
                <FiPaperclip size={18} />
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
          aria-label="Send message"
        >
          <FiSend size={18} />
        </ActionIcon>
      </Group>
    </div>
  );
};

export { ChatInput };
