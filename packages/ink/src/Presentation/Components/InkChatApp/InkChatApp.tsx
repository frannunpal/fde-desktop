import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import type { FC } from 'react';
import { ChatWindow, type ChatActionButton } from '@fde-desktop/chat';
import { Box, Alert, Button } from '@mantine/core';
import { useFiIconElement, useNotifications, type WindowContentProps } from '@fde-desktop/fde-core';
import { useInkStory } from '../../Hooks/useInkStory';
import { useFdeAvatarColor } from '../../Hooks/useFdeAvatarColor';
import { useInkStoryPersistence } from '../../Stores/inkStoryStore';
import defaultStoryJson from '../../../Assets/Ink/TheInterceptFixed.json';
import classes from './InkChatApp.module.css';

export interface InkChatAppProps extends WindowContentProps {
  storyJson?: object;
  /** Unique identifier for story persistence. If not provided, persistence is disabled. */
  storyId?: string;
  /** Delay in milliseconds between messages to simulate typing */
  typingDelay?: number;
  /** Enable action buttons from story tags */
  enableActionButtons?: boolean;
  /** Enable auto-save to localStorage (requires storyId) */
  autoSave?: boolean;
  /** Enable auto-load from localStorage on mount (requires storyId) */
  autoLoad?: boolean;
}

export const InkChatApp: FC<InkChatAppProps> = ({
  window: win,
  notifyReady,
  storyJson: propStoryJson,
  storyId = 'default-story',
  typingDelay = 800,
  enableActionButtons = true,
  autoSave = true,
  autoLoad = true,
}) => {
  const huntIcon = useFiIconElement('FiTarget');
  const thinkIcon = useFiIconElement('FiZap');
  const planIcon = useFiIconElement('FiClock');
  const waitIcon = useFiIconElement('FiEye');

  const actionConfig = useMemo(() => ({
    hunt: { icon: huntIcon, color: 'red' as const, label: 'Hunt' },
    think: { icon: thinkIcon, color: 'blue' as const, label: 'Think' },
    plan: { icon: planIcon, color: 'green' as const, label: 'Plan' },
    wait: { icon: waitIcon, color: 'gray' as const, label: 'Wait' },
  }), [huntIcon, thinkIcon, planIcon, waitIcon]);
  const contentData = win?.contentData as { storyJson?: object } | undefined;
  const json = propStoryJson ?? contentData?.storyJson ?? defaultStoryJson;
  const [error, setError] = useState<string | null>(null);

  const { state, isInitialized, continueStory, makeChoice, save, load, reset } = useInkStory(json);
  const { notify } = useNotifications();
  const getAvatarColor = useFdeAvatarColor();
  
  // Persistence hook for localStorage
  const persistence = useInkStoryPersistence(storyId);
  const hasLoadedRef = useRef(false);
  
  // Track visible messages (with delay for loading animation)
  const [visibleHistory, setVisibleHistory] = useState<typeof state.history>([]);
  const [isLoadingMessage, setIsLoadingMessage] = useState(false);
  const lastHistoryLengthRef = useRef(0);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNotifiedRef = useRef<string | null>(null);

  // Handle story errors
  useEffect(() => {
    if (state.error) {
      if (state.error.type === 'RUNTIME_ERROR') {
        notify('Warning', state.error.message, { fcIcon: 'FcHighPriority' });
      } else {
        setError(state.error.message);
      }
    }
  }, [state.error, notify]);

  // Handle message appearance with loading delay
  // Loading appears FIRST, then the message is added to visible history
  useEffect(() => {
    if (!isInitialized) return;
    
    const currentLength = state.history.length;
    const lastLength = lastHistoryLengthRef.current;
    
    // Clean up any pending timeout on effect re-run
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
    
    // New messages arrived
    if (currentLength > lastLength) {
      // Show loading indicator first
      setIsLoadingMessage(true);
      lastHistoryLengthRef.current = currentLength;
      
      // After delay, show the new messages
      loadingTimeoutRef.current = setTimeout(() => {
        setVisibleHistory([...state.history]);
        setIsLoadingMessage(false);
        loadingTimeoutRef.current = null;
      }, typingDelay);
    }
    // Reset when history is cleared (e.g., story reset)
    else if (currentLength === 0 && lastLength > 0) {
      setVisibleHistory([]);
      lastHistoryLengthRef.current = 0;
    }
    
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [state.history, isInitialized, typingDelay]);
  
  // Sync visible history on initial load
  useEffect(() => {
    if (isInitialized && state.history.length > 0 && visibleHistory.length === 0) {
      lastHistoryLengthRef.current = state.history.length;
    }
  }, [isInitialized, state.history.length, visibleHistory.length]);

  // Notify on choices
  useEffect(() => {
    if (!isInitialized || !state.currentText) return;
    if (state.currentText === lastNotifiedRef.current) return;
    lastNotifiedRef.current = state.currentText;
    
    if (state.currentChoices.length > 0) {
      notify('Decision', 'A choice awaits...', { fcIcon: 'FcFilmReel', autoClose: 3000 });
    }
  }, [state.currentText, state.currentChoices.length, isInitialized, notify]);

  // Auto-load saved state on mount
  useEffect(() => {
    if (!autoLoad || !isInitialized || hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    
    const savedState = persistence.load();
    if (savedState) {
      try {
        load(savedState);
        console.log('[InkChatApp] Loaded saved story state');
      } catch (e) {
        console.warn('[InkChatApp] Failed to load saved state:', e);
      }
    }
  }, [autoLoad, isInitialized, persistence, load]);

  // Auto-save when history changes (debounced to prevent loops)
  useEffect(() => {
    if (!autoSave || !isInitialized || state.history.length === 0) return;
    
    // Debounce save to prevent rapid re-saves
    const timeoutId = setTimeout(() => {
      const savedJson = save();
      persistence.save(savedJson);
    }, 500);
    
    return () => clearTimeout(timeoutId);
  }, [autoSave, isInitialized, state.history.length]); // Intentionally exclude save and persistence to prevent loops

  const chatMessages = useMemo(() => {
    return visibleHistory.map((entry, idx) => {
      const speakerName = entry.tags?.find(t => t.startsWith('speaker:'))?.replace('speaker:', '') ?? 'Narrator';
      
      return {
        id: `msg-${idx}`,
        content: entry.text,
        sender: 'other' as import('@fde-desktop/chat').MessageSender,
        senderName: speakerName,
        avatarColor: getAvatarColor(speakerName),
        timestamp: new Date(entry.timestamp),
        status: 'sent' as const,
      };
    });
  }, [visibleHistory, getAvatarColor]);

  // Determine what to show in typing indicator
  const displayTypingText = useMemo(() => {
    // If loading a new message, show typing indicator with speaker name
    if (isLoadingMessage) {
      const nextIndex = visibleHistory.length;
      const nextEntry = state.history[nextIndex];
      const speaker = nextEntry?.tags?.find(t => t.startsWith('speaker:'))?.replace('speaker:', '') ?? 'Narrator';
      return `${speaker} is typing...`;
    }
    return undefined;
  }, [isLoadingMessage, visibleHistory.length, state.history]);

  const storyChoices = useMemo(() =>
    state.currentChoices.map(c => ({
      id: c.id,
      text: c.text,
      disabled: false,
    })),
  [state.currentChoices]);

  // Extract action buttons from current tags
  const actionButtons = useMemo((): ChatActionButton[] | undefined => {
    if (!enableActionButtons || state.currentChoices.length > 0) {
      return undefined;
    }

    const actions = state.currentTags
      .filter(tag => tag.startsWith('action:'))
      .map(tag => tag.replace('action:', ''))
      .filter(action => actionConfig[action as keyof typeof actionConfig]);

    if (actions.length === 0) return undefined;

    return actions.map(action => {
      const config = actionConfig[action as keyof typeof actionConfig];
      return {
        id: `action-${action}`,
        label: config.label,
        icon: config.icon,
        variant: 'light' as const,
        color: config.color,
        onClick: () => {
          // Trigger the action - this would integrate with the story engine
          // For now, continue the story with the action as context
          console.log(`Action triggered: ${action}`);
          continueStory(true);
        },
      };
    });
  }, [state.currentTags, state.currentChoices.length, enableActionButtons, continueStory, actionConfig]);

  const handleActionClick = useCallback((actionId: string) => {
    const action = actionId.replace('action-', '');
    console.log(`Action clicked: ${action}`);
    continueStory(true);
  }, [continueStory]);

  // Update action buttons with the correct onClick handler
  // Only show action buttons after typing delay finishes (isLoadingMessage=false)
  const finalActionButtons = useMemo(() => {
    if (!actionButtons || isLoadingMessage) return undefined;
    return actionButtons.map(btn => ({
      ...btn,
      onClick: () => handleActionClick(btn.id),
    }));
  }, [actionButtons, handleActionClick, isLoadingMessage]);

  // Compute input mode: 'story' for choices/buttons, 'chat' for freeform input
  const inputMode = useMemo((): 'chat' | 'story' => {
    // Show 'story' mode when we have choices or action buttons (after loading)
    if ((storyChoices.length > 0) || (finalActionButtons && finalActionButtons.length > 0)) {
      return 'story';
    }
    // Otherwise show normal chat input
    return 'chat';
  }, [storyChoices.length, finalActionButtons]);

  useEffect(() => {
    notifyReady?.({ reset, canContinue: state.canContinue, isEnded: state.isEnded });
  }, [notifyReady, reset, state.canContinue, state.isEnded]);

  if (error) {
    return (
      <Box p="md" h="100%">
        <Alert title="Story Error" color="red">
          {error}
          <Button mt="md" onClick={() => { setError(null); reset(); }}>Retry</Button>
        </Alert>
      </Box>
    );
  }

  if (!isInitialized) {
    return (
      <Box p="md" h="100%" className={classes.loadingContainer}>
        Loading story...
      </Box>
    );
  }

  return (
    <Box p="md" h="100%" className={classes.root}>
      <ChatWindow
        messages={chatMessages}
        onSend={() => {}}
        mode={inputMode}
        storyChoices={storyChoices}
        onStoryChoice={makeChoice}
        canContinueStory={state.canContinue}
        onStoryContinue={() => continueStory(true)}
        typingText={displayTypingText}
        showTimestamps={true}
        showSenderName={true}
        maxHeight="calc(100vh - 100px)"
        actionButtons={finalActionButtons}
      />
    </Box>
  );
};