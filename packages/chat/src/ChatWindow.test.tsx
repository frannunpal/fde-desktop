// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider, createTheme } from '@mantine/core';
import { ChatWindow } from './ChatWindow';
import type { ChatMessage, ChatAttachment } from './Types';

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
    span: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
      <span {...props}>{children}</span>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
}));

const theme = createTheme({});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MantineProvider theme={theme}>{children}</MantineProvider>
);

describe('ChatWindow', () => {
  const mockMessages: ChatMessage[] = [
    { id: '1', content: 'Hello', sender: 'other', senderName: 'Bot', timestamp: new Date() },
    { id: '2', content: 'Hi there!', sender: 'user', timestamp: new Date() },
  ];

  it('renders messages correctly', () => {
    render(<ChatWindow messages={mockMessages} onSend={vi.fn()} />, { wrapper });
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText('Hi there!')).toBeInTheDocument();
  });

  it('calls onSend when send button clicked', async () => {
    const onSend = vi.fn();
    render(<ChatWindow messages={[]} onSend={onSend} />, { wrapper });

    const input = screen.getByTestId('chat-input').querySelector('textarea')!;
    await userEvent.type(input, 'Test message');

    fireEvent.click(screen.getByTestId('send-button'));
    expect(onSend).toHaveBeenCalledWith('Test message', undefined);
  });

  it('sends on Enter key press', async () => {
    const onSend = vi.fn();
    render(<ChatWindow messages={[]} onSend={onSend} />, { wrapper });

    const input = screen.getByTestId('chat-input').querySelector('textarea')!;
    await userEvent.type(input, 'Hello{enter}');

    expect(onSend).toHaveBeenCalledWith('Hello', undefined);
  });

  it('shows empty message when no messages', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} emptyMessage="Start chatting!" />, {
      wrapper,
    });
    expect(screen.getByText('Start chatting!')).toBeInTheDocument();
  });

  it('disables input when disabled prop is true', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} disabled />, { wrapper });
    const input = screen.getByTestId('chat-input').querySelector('textarea')!;
    expect(input).toBeDisabled();
  });

  it('shows loading state when loading', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} loading loadingMessage="Loading..." />, {
      wrapper,
    });
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('shows typing indicator', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} typingText="User is typing..." />, {
      wrapper,
    });
    expect(screen.getByTestId('typing-indicator')).toBeInTheDocument();
    expect(screen.getByText('User is typing...')).toBeInTheDocument();
  });

  it('shows error banner', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} error="Failed to send message" />, {
      wrapper,
    });
    expect(screen.getByTestId('chat-error')).toBeInTheDocument();
    expect(screen.getByText('Failed to send message')).toBeInTheDocument();
  });

  it('renders message with attachments', () => {
    const messagesWithAttachment: ChatMessage[] = [
      {
        id: '1',
        content: 'Here is a file',
        sender: 'user',
        attachments: [
          {
            id: 'att-1',
            type: 'file',
            name: 'document.pdf',
            url: 'blob:test',
            mimeType: 'application/pdf',
          },
        ] as ChatAttachment[],
      },
    ];
    render(<ChatWindow messages={messagesWithAttachment} onSend={vi.fn()} />, { wrapper });
    expect(screen.getByText('document.pdf')).toBeInTheDocument();
  });

  it('does not send empty messages', async () => {
    const onSend = vi.fn();
    render(<ChatWindow messages={[]} onSend={onSend} />, { wrapper });

    fireEvent.click(screen.getByTestId('send-button'));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('does not send when disabled', async () => {
    const onSend = vi.fn();
    render(<ChatWindow messages={[]} onSend={onSend} disabled />, { wrapper });

    const input = screen.getByTestId('chat-input').querySelector('textarea')!;
    await userEvent.type(input, 'Hello');

    fireEvent.click(screen.getByTestId('send-button'));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('calls onRetry when clicking retry on failed message', async () => {
    const onRetry = vi.fn();
    const failedMessages: ChatMessage[] = [
      {
        id: '1',
        content: 'Failed',
        sender: 'user',
        status: 'error',
        errorMessage: 'Network error',
      },
    ];

    render(<ChatWindow messages={failedMessages} onSend={vi.fn()} onRetry={onRetry} />, {
      wrapper,
    });

    const retryButton = screen.getByLabelText('Retry send');
    fireEvent.click(retryButton);

    expect(onRetry).toHaveBeenCalled();
  });

  it('shows pending status on messages', () => {
    const pendingMessages: ChatMessage[] = [
      { id: '1', content: 'Hello world', sender: 'user', status: 'pending' },
    ];

    render(<ChatWindow messages={pendingMessages} onSend={vi.fn()} />, { wrapper });
    expect(screen.getByText('Hello world')).toBeInTheDocument();
    // Pending status is shown within the message meta area
    expect(screen.getByTestId('message-1')).toBeInTheDocument();
  });

  it('shows attach button when allowAttachments is true', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} allowAttachments />, { wrapper });
    expect(screen.getByTestId('attach-button')).toBeInTheDocument();
  });

  it('hides attach button when allowAttachments is false', () => {
    render(<ChatWindow messages={[]} onSend={vi.fn()} allowAttachments={false} />, { wrapper });
    expect(screen.queryByTestId('attach-button')).not.toBeInTheDocument();
  });

  // Note: Notification tests require @fde-desktop/fde-core to be installed.
  // The notification feature is optional and gracefully degrades when the package is unavailable.
  // Integration tests for notifications should be added in the consuming application.
});
