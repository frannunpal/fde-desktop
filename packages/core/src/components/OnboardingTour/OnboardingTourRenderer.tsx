/**
 * OnboardingTourRenderer — Tour overlay with CSS selector-based target resolution
 *
 * OVERLAY and POPOVER render via createPortal to document.body with position:fixed
 * and absolute screen coordinates. This avoids jitter from framer-motion transforms
 * on the window when minimized/restored/dragged.
 */
import { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';
import { isTourCompleted, markTourCompleted } from '../../stores/onboardingStore';

const CUTOUT_PADDING = 8;
const POPOVER_OFFSET = 16;

export interface OnboardingTourRendererProps {
  appId: string;
  steps: OnboardingTourStep[];
  autoStart?: boolean;
  onComplete?: () => void;
  onSkip?: () => void;
}

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function useTourState(
  steps: OnboardingTourStep[],
  options?: {
    onComplete?: () => void;
    onSkip?: () => void;
  },
) {
  const [currentStepIndex, setCurrentStepIndex] = useState<number | undefined>(undefined);
  const [isActive, setIsActive] = useState(false);
  const startTour = useCallback(() => {
    if (steps.length === 0) return;
    setCurrentStepIndex(0);
    setIsActive(true);
  }, [steps.length]);
  const endTour = useCallback(() => {
    setIsActive(false);
    setCurrentStepIndex(undefined);
  }, []);
  const skipTour = useCallback(() => {
    setIsActive(false);
    setCurrentStepIndex(undefined);
    options?.onSkip?.();
  }, [options]);
  const nextStep = useCallback(() => {
    if (currentStepIndex === undefined) return;
    if (currentStepIndex >= steps.length - 1) {
      options?.onComplete?.();
      setIsActive(false);
      setCurrentStepIndex(undefined);
    } else {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  }, [currentStepIndex, steps.length, options]);
  const prevStep = useCallback(() => {
    if (currentStepIndex === undefined || currentStepIndex <= 0) return;
    setCurrentStepIndex(currentStepIndex - 1);
  }, [currentStepIndex]);
  const currentStep = currentStepIndex !== undefined ? steps[currentStepIndex] : undefined;
  return {
    currentStep,
    currentStepIndex,
    isActive,
    startTour,
    endTour,
    skipTour,
    nextStep,
    prevStep,
  };
}

export function OnboardingTourRenderer({
  appId,
  steps,
  autoStart = true,
  onComplete,
  onSkip,
}: OnboardingTourRendererProps) {
  const [shouldAutoStart] = useState(() => autoStart && !isTourCompleted(appId));
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const rafRef = useRef<number>(0);

  const tour = useTourState(steps, {
    onComplete: () => {
      markTourCompleted(appId);
      onComplete?.();
    },
    onSkip: () => {
      onSkip?.();
    },
  });

  const currentStep = tour.currentStep;
  const currentIndex = tour.currentStepIndex;
  const isActive = tour.isActive;

  useEffect(() => {
    if (shouldAutoStart && steps.length > 0) tour.startTour();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tour is a new object every render, only run on mount / when steps change
  }, [shouldAutoStart, steps.length]);

  // Measure target element using absolute screen coordinates
  const measure = useCallback(() => {
    if (!currentStep) {
      setTargetRect(null);
      return;
    }
    try {
      const el = document.querySelector(currentStep.id);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const t = el.getBoundingClientRect();
      setTargetRect({ left: t.left, top: t.top, width: t.width, height: t.height });
    } catch {
      setTargetRect(null);
    }
  }, [currentStep]);

  // Subscribe to measurements while tour is active
  useEffect(() => {
    if (!isActive || currentIndex === undefined) return;

    const poll = setInterval(measure, 100);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);

    return () => {
      clearInterval(poll);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      // eslint-disable-next-line react-hooks/exhaustive-deps -- rafRef is a stable ref, never changes
      const raf = rafRef.current;
      cancelAnimationFrame(raf);
    };
  }, [isActive, currentIndex, measure]);

  useEffect(() => {
    if (!isActive || !currentStep || currentIndex === undefined) return;
    try {
      const el = document.querySelector(currentStep.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch {
      // Element may not exist yet
    }
  }, [isActive, currentIndex, currentStep]);

  if (!isActive || !currentStep || steps.length === 0) return null;

  const totalSteps = steps.length;
  const stepNumber = (currentIndex ?? 0) + 1;
  const isLastStep = (currentIndex ?? 0) >= totalSteps - 1;
  const hasTarget = targetRect !== null;

  const popoverLeft = hasTarget ? targetRect.left : '50%';
  const popoverTop = hasTarget ? targetRect.top + targetRect.height + POPOVER_OFFSET : '50%';
  const popoverTransform = !hasTarget ? 'translate(-50%, -50%)' : undefined;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        pointerEvents: 'auto',
      }}
    >
      {/* Backdrop — tinted overlay */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Cutout — hole in the backdrop revealing the target */}
      {hasTarget && (
        <div
          style={{
            position: 'fixed',
            left: targetRect.left - CUTOUT_PADDING,
            top: targetRect.top - CUTOUT_PADDING,
            width: targetRect.width + CUTOUT_PADDING * 2,
            height: targetRect.height + CUTOUT_PADDING * 2,
            zIndex: 1,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
            borderRadius: 8,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Popover — step content */}
      <div
        style={{
          position: 'fixed',
          left: popoverLeft,
          top: popoverTop,
          transform: popoverTransform,
          zIndex: 2,
          maxWidth: 360,
          width: '100%',
          background: 'var(--mantine-color-body, #1a1b1e)',
          border: '1px solid var(--mantine-color-default-border, #373a40)',
          borderRadius: 8,
          padding: 16,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
          fontFamily: 'var(--mantine-font-family, sans-serif)',
          color: 'var(--mantine-color-text, #c1c2c5)',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--mantine-color-dimmed, #909296)' }}>
            {stepNumber} / {totalSteps}
          </span>
          <button
            onClick={() => tour.skipTour()}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--mantine-color-dimmed, #909296)',
              fontSize: 16,
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        {currentStep.title && typeof currentStep.title === 'string' && (
          <h4 style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600 }}>{currentStep.title}</h4>
        )}
        {currentStep.content && typeof currentStep.content === 'string' && (
          <p
            style={{
              margin: 0,
              fontSize: 13,
              lineHeight: 1.4,
              color: 'var(--mantine-color-dimmed, #909296)',
            }}
          >
            {currentStep.content}
          </p>
        )}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 12,
            alignItems: 'center',
          }}
        >
          <button
            disabled={currentIndex === 0}
            onClick={() => tour.prevStep()}
            style={{
              background: 'transparent',
              border: '1px solid var(--mantine-color-default-border, #373a40)',
              borderRadius: 4,
              padding: '4px 12px',
              cursor: currentIndex === 0 ? 'default' : 'pointer',
              color:
                currentIndex === 0
                  ? 'var(--mantine-color-dimmed, #909296)'
                  : 'var(--mantine-color-text, #c1c2c5)',
              fontSize: 12,
              fontFamily: 'inherit',
            }}
          >
            Prev
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => tour.skipTour()}
              style={{
                background: 'transparent',
                border: '1px solid var(--mantine-color-default-border, #373a40)',
                borderRadius: 4,
                padding: '4px 12px',
                cursor: 'pointer',
                color: 'var(--mantine-color-text, #c1c2c5)',
                fontSize: 12,
                fontFamily: 'inherit',
              }}
            >
              Skip
            </button>
            <button
              onClick={() => (isLastStep ? tour.endTour() : tour.nextStep())}
              style={{
                background: 'var(--mantine-primary-color-filled, #228be6)',
                border: 'none',
                borderRadius: 4,
                padding: '4px 12px',
                cursor: 'pointer',
                color: '#fff',
                fontSize: 12,
                fontFamily: 'inherit',
              }}
            >
              {isLastStep ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
