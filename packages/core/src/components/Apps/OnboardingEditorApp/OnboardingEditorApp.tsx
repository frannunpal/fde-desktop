/**
 * OnboardingEditorApp — Visual editor for onboarding tour steps
 *
 * Opens as a child window from the parent app (e.g. WelcomeApp).
 * Provides a timeline of steps (left) and a TipTap markdown editor (right).
 */
import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import {
  Container,
  Group,
  Text,
  Title,
  Timeline,
  Button,
  ActionIcon,
  Stack,
  Paper,
  ScrollArea,
  TextInput,
  Divider,
} from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import { TipTapEditorLazy } from '../../Shared/TipTapEditor';
import { usePickSelectorStore } from '../../../stores/pickSelectorStore';
import { useOnboardingStore } from '../../../stores/onboardingStore';
import type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';

/** Extended step type carrying pick selector metadata */
interface EditorStep extends OnboardingTourStep {
  _bulletHtml?: string;
  title?: OnboardingTourStep['title'];
}

interface OnboardingEditorContentData {
  appId?: string;
  steps?: EditorStep[];
}

const OnboardingEditorApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const { t } = useTranslation('onboarding');

  const contentData = win?.contentData as OnboardingEditorContentData | undefined;
  const appId = contentData?.appId ?? 'unknown';
  const initialSteps = contentData?.steps ?? [];

  const [steps, setSteps] = useState<EditorStep[]>(initialSteps);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [content, setContent] = useState<string>(steps[0]?.content?.toString() ?? '');
  const [selectorValid, setSelectorValid] = useState<boolean | null>(null);

  const pickSelector = usePickSelectorStore();

  const currentStep = steps[selectedIndex];

  // Highlight the element matching the current step's CSS selector
  useEffect(() => {
    // Clean up previous highlight
    document.querySelectorAll('[data-onboarding-highlight]').forEach(el => {
      el.removeAttribute('data-onboarding-highlight');
      (el as HTMLElement).style.outline = '';
    });

    if (!currentStep?.id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- legitimate: sync React state with external DOM highlight
      setSelectorValid(null);
      return;
    }

    try {
      const el = document.querySelector(currentStep.id);
      if (el) {
        (el as HTMLElement).style.outline = '3px solid var(--mantine-color-blue-filled, #228be6)';
        (el as HTMLElement).style.outlineOffset = '2px';
        el.setAttribute('data-onboarding-highlight', 'true');
        setSelectorValid(true);
      } else {
        setSelectorValid(false);
      }
    } catch {
      setSelectorValid(false);
    }

    return () => {
      document.querySelectorAll('[data-onboarding-highlight]').forEach(el => {
        el.removeAttribute('data-onboarding-highlight');
        (el as HTMLElement).style.outline = '';
      });
    };
  }, [currentStep?.id]);

  // Notify parent that editor is ready
  useEffect(() => {
    notifyReady?.({});
  }, [notifyReady]);

  // Handle pick selector result
  const resultRef = useRef<string | null>(null);
  useEffect(() => {
    if (pickSelector.result && selectedIndex !== undefined) {
      // Guard against re-applying the same result
      if (resultRef.current === pickSelector.result.selector) return;
      resultRef.current = pickSelector.result.selector;

      const updated = [...steps];
      updated[selectedIndex] = {
        ...updated[selectedIndex],
        id: pickSelector.result.selector,
        _bulletHtml: pickSelector.result.html,
      };
      setSteps(updated);
      // Clear result from store so it doesn't re-fire
      usePickSelectorStore.setState({ result: null });
    } else if (!pickSelector.result) {
      resultRef.current = null;
    }
  }, [pickSelector.result, selectedIndex, steps]);

  // Sync local steps to the onboarding store so parent window reflects edits
  useEffect(() => {
    if (appId && steps.length > 0) {
      useOnboardingStore.getState().updateSteps(appId, steps);
    }
  }, [appId, steps]);

  const handleStartPick = useCallback(() => {
    if (pickSelector.active) {
      pickSelector.cancelPick();
    } else {
      pickSelector.startPick(appId);
    }
  }, [appId, pickSelector]);

  const handleAddStep = useCallback(() => {
    const newStep: EditorStep = {
      id: `step-${steps.length + 1}`,
      title: t('newStep'),
      content: '',
    };
    setSteps(prev => [...prev, newStep]);
    setSelectedIndex(steps.length);
  }, [steps.length, t]);

  const handleDeleteStep = useCallback(
    (index: number) => {
      setSteps(prev => prev.filter((_, i) => i !== index));
      setSelectedIndex(prev => Math.min(prev, steps.length - 2));
    },
    [steps.length],
  );

  const handleStepTitleChange = useCallback(
    (value: string) => {
      const updated = [...steps];
      updated[selectedIndex] = { ...updated[selectedIndex], title: value };
      setSteps(updated);
    },
    [selectedIndex, steps],
  );

  const handleStepIdChange = useCallback(
    (value: string) => {
      const updated = [...steps];
      updated[selectedIndex] = { ...updated[selectedIndex], id: value };
      setSteps(updated);
    },
    [selectedIndex, steps],
  );

  const handleContentChange = useCallback(
    (newContent: string) => {
      setContent(newContent);
      const updated = [...steps];
      updated[selectedIndex] = { ...updated[selectedIndex], content: newContent };
      setSteps(updated);
    },
    [selectedIndex, steps],
  );

  const stepNumber = selectedIndex !== undefined ? (selectedIndex ?? 0) + 1 : 0;

  return (
    <Container
      fluid
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: 0,
        overflow: 'hidden',
      }}
    >
      {/* Menubar */}
      <Group
        p="xs"
        gap="xs"
        style={{
          borderBottom: '1px solid var(--mantine-color-default-border)',
          flexShrink: 0,
        }}
      >
        <Button
          variant={pickSelector.active ? 'filled' : 'light'}
          color={pickSelector.active ? 'red' : undefined}
          size="xs"
          leftSection={pickSelector.active ? '✕' : '🎯'}
          onClick={handleStartPick}
        >
          {pickSelector.active ? t('cancelPick') : t('pickSelector')}
        </Button>
        <Button variant="subtle" size="xs" leftSection="＋" onClick={handleAddStep}>
          {t('addStep')}
        </Button>
        {selectedIndex !== undefined && steps.length > 1 && (
          <Button
            variant="subtle"
            size="xs"
            color="red"
            onClick={() => handleDeleteStep(selectedIndex)}
          >
            {t('delete')}
          </Button>
        )}
        <div style={{ flex: 1 }} />
        <Button
          variant="light"
          size="xs"
          leftSection="⬇"
          onClick={() => {
            const blob = new Blob([JSON.stringify(steps, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'onboarding.json';
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          {t('exportJson')}
        </Button>
      </Group>

      {/* Main: Timeline (left) + Editor (right) */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left: Timeline */}
        <Paper
          withBorder
          style={{
            width: 280,
            flexShrink: 0,
            borderRight: '1px solid var(--mantine-color-default-border)',
            borderRadius: 0,
          }}
        >
          <ScrollArea style={{ height: '100%' }} p="md">
            <Timeline active={selectedIndex} bulletSize={32} lineWidth={2}>
              {steps.map((step, i) => (
                <Timeline.Item
                  key={step.id + i}
                  bullet={
                    step._bulletHtml ? (
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 8,
                          fontWeight: 700,
                          lineHeight: 1,
                          textAlign: 'center',
                          textTransform: 'uppercase',
                          color:
                            selectedIndex === i
                              ? 'var(--mantine-color-white)'
                              : 'var(--mantine-color-dimmed)',
                          backgroundColor:
                            selectedIndex === i
                              ? 'var(--mantine-color-blue-filled)'
                              : 'var(--mantine-color-default-border)',
                        }}
                        title={step.id}
                      >
                        {(() => {
                          const match = step._bulletHtml?.match(/<(\w+)/);
                          const tag = match ? match[1] : '?';
                          return tag.length <= 5 ? tag : tag.slice(0, 4);
                        })()}
                      </div>
                    ) : (
                      <Text size="xs" fw={700}>
                        {i + 1}
                      </Text>
                    )
                  }
                  title={
                    <Text
                      size="sm"
                      fw={selectedIndex === i ? 700 : 500}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedIndex(i)}
                    >
                      {(typeof step.title === 'function' ? step.id : step.title) || step.id}
                    </Text>
                  }
                  onClick={() => setSelectedIndex(i)}
                  style={{ cursor: 'pointer' }}
                >
                  <Text size="xs" c="dimmed" style={{ fontFamily: 'monospace', fontSize: 10 }}>
                    {step.id}
                  </Text>
                </Timeline.Item>
              ))}
            </Timeline>
          </ScrollArea>
        </Paper>

        {/* Right: Editor */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {currentStep ? (
            <ScrollArea style={{ flex: 1 }} p="md">
              <Stack gap="sm">
                <Group justify="space-between" align="center">
                  <Title order={5}>
                    {t('step')} {stepNumber}:{' '}
                    {(typeof currentStep.title === 'function'
                      ? currentStep.id
                      : currentStep.title) || t('untitled')}
                  </Title>
                </Group>

                <TextInput
                  label={t('cssSelector')}
                  value={currentStep.id || ''}
                  onChange={e => handleStepIdChange(e.currentTarget.value)}
                  size="sm"
                  description={t('cssSelectorDesc')}
                  error={
                    selectorValid === false ? 'Selector does not match any element' : undefined
                  }
                  rightSection={
                    <Group gap={4}>
                      {selectorValid === true && (
                        <Text size="xs" c="green" fw={700}>
                          ✓
                        </Text>
                      )}
                      {selectorValid === false && (
                        <Text size="xs" c="red" fw={700}>
                          ✗
                        </Text>
                      )}
                      <ActionIcon
                        variant={pickSelector.active ? 'filled' : 'subtle'}
                        color={pickSelector.active ? 'red' : undefined}
                        size="xs"
                        onClick={handleStartPick}
                        title={pickSelector.active ? t('cancelPicking') : t('pickElement')}
                      >
                        {pickSelector.active ? '✕' : '🎯'}
                      </ActionIcon>
                    </Group>
                  }
                />

                <TextInput
                  label={t('title')}
                  value={typeof currentStep.title === 'string' ? currentStep.title : ''}
                  onChange={e => handleStepTitleChange(e.currentTarget.value)}
                  size="sm"
                />

                <Divider label={t('contentDivider')} labelPosition="center" />

                <div
                  style={{
                    minHeight: 300,
                    border: '1px solid var(--mantine-color-default-border)',
                    borderRadius: 4,
                  }}
                >
                  <TipTapEditorLazy initialContent={content} onChange={handleContentChange} />
                </div>
              </Stack>
            </ScrollArea>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'var(--mantine-color-dimmed)',
              }}
            >
              <Text>{t('noSteps')}</Text>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
};

export default OnboardingEditorApp;
