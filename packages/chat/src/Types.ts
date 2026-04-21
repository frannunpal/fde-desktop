/**
 * @fde-desktop/chat - Types
 * TypeScript interfaces for the ChatWindow component
 */

export type MessageSender = 'user' | 'system' | 'other';

export type MessageStatus = 'pending' | 'sent' | 'error';

export interface ChatAttachment {
  id: string;
  type: 'image' | 'file' | 'audio' | 'video';
  name: string;
  url: string; // URL of the file (blob:// or idb://)
  size?: number; // bytes
  mimeType?: string;
  thumbnailUrl?: string; // For images/videos
}

export interface ChatMessage {
  id: string;
  content: string; // Message text (can be empty if only attachments)
  sender: MessageSender;
  senderName?: string;
  timestamp?: Date;
  avatarUrl?: string;
  avatarIcon?: string; // Icon name for avatar fallback
  attachments?: ChatAttachment[];
  status?: MessageStatus;
  errorMessage?: string; // Error message if status === 'error'
  isRead?: boolean;
}

export interface ChatWindowProps {
  messages: ChatMessage[];
  onSend: (content: string, attachments?: File[]) => void | Promise<void>;
  onRetry?: (messageId: string) => void | Promise<void>;
  onAttachmentClick?: (attachment: ChatAttachment) => void;
  placeholder?: string;
  disabled?: boolean;
  showTimestamps?: boolean;
  showAvatars?: boolean;
  showSenderName?: boolean;
  maxHeight?: string;
  className?: string;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  loading?: boolean;
  loadingMessage?: string;
  typingText?: string;
  typingAvatarUrl?: string;
  allowAttachments?: boolean;
  acceptedFileTypes?: string[];
  maxAttachmentSize?: number;
  maxAttachments?: number;
  error?: string | null;
  /** Enable desktop notifications for new messages (requires @fde-desktop/fde-core) */
  enableNotifications?: boolean;
  /** Custom notification handler. Receives message that triggered the notification. Return true to prevent default notification. */
  onNotification?: (message: ChatMessage) => boolean | void;
}
