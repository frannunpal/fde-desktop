/**
 * OnboardingTourRenderer — Tour overlay with CSS selector-based target resolution
 *
 * OVERLAY (backdrop + cutout) renders inline inside the window (part of its DOM tree)
 * so it stays below other windows. POPOVER renders via Portal to overflow if needed.
 * Coordinates are window-relative (computed via getBoundingClientRect offset).
 */
import { useEffect, useState, useCallback, useRef } from 'react';
import type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';
import { isTourCompleted, markTourCompleted } from '../../stores/onboardingStore';
import classes from './OnboardingTour.module.css';

const CUTOUT_PADDING = 8;
const POPOVER_OFFSET = 16;

export interface OnboardingTourRendererProps {
  appId: string;
  steps: OnboardingTourStep[];
  autoStart?: boolean;
  onComplete?: () => void;
  onSkip?: () => void;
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

function getWindowRect(): { left: number; top: number; width: number; height: number } {
  const el = document.querySelector('[data-testid^="window-"]');
  if (el) {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
}

export function OnboardingTourRenderer({
  appId,
  steps,
  autoStart = true,
  onComplete,
  onSkip,
}: OnboardingTourRendererProps) {
  const [shouldAutoStart] = useState(() => autoStart && !isTourCompleted(appId));
  const [position, setPosition] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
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
  }, [shouldAutoStart, steps.length, tour]);

  // Measure target position relative to window
  const measure = useCallback(() => {
    if (!currentStep) {
      setPosition(null);
      return;
    }
    try {
      const el = document.querySelector(currentStep.id);
      if (!el) {
        setPosition(null);
        return;
      }
      const t = el.getBoundingClientRect();
      const w = getWindowRect();
      setPosition({ x: t.left - w.left, y: t.top - w.top, width: t.width, height: t.height });
    } catch {
      setPosition(null);
    }
  }, [currentStep]);

  // Subscribe to measurements while tour is active; cleanup resets position
  useEffect(() => {
    if (!isActive || currentIndex === undefined) return;

    const init = setTimeout(measure, 50);
    const poll = setInterval(measure, 100);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);

    const raf = rafRef.current;
    return () => {
      clearTimeout(init);
      clearInterval(poll);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(raf);
      setPosition(null);
    };
  }, [isActive, currentIndex, measure]);

  useEffect(() => {
    if (!isActive || !currentStep || currentIndex === undefined) return;
    try {
      document
        .querySelector(currentStep.id)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch {
      // Element may not exist yet; retry on next measurement cycle
    }
  }, [isActive, currentIndex, currentStep]);

  if (!isActive || !currentStep || steps.length === 0) return null;

  const totalSteps = steps.length;
  const stepNumber = (currentIndex ?? 0) + 1;
  const isLastStep = (currentIndex ?? 0) >= totalSteps - 1;
  const hasTarget = position !== null;

  return (
    <>
      {/* OVERLAY — inline inside the window */}
      <div className={classes.overlayInline}>
        <div className={classes.overlayBackdrop} />
        {hasTarget && (
          <div
            className={classes.overlayCutout}
            style={{
              left: position!.x - CUTOUT_PADDING,
              top: position!.y - CUTOUT_PADDING,
              width: position!.width + CUTOUT_PADDING * 2,
              height: position!.height + CUTOUT_PADDING * 2,
            }}
          />
        )}
      </div>

      {/* POPOVER — inline too, so it moves instantly with the window.
          position:absolute relative to the window; can overflow naturally. */}
      <div
        className={classes.overlayPopover}
        style={{
          position: 'absolute',
          left: hasTarget ? position!.x : '50%',
          top: hasTarget ? position!.y + position!.height + POPOVER_OFFSET : '50%',
          transform: hasTarget ? undefined : 'translate(-50%, -50%)',
        }}
      >
        <div className={classes.popoverHeader}>
          <span className={classes.stepCounter}>
            {stepNumber} / {totalSteps}
          </span>
          <button
            className={classes.closeButton}
            onClick={() => tour.skipTour()}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        {currentStep.title && typeof currentStep.title === 'string' && (
          <h4 className={classes.stepTitle}>{currentStep.title}</h4>
        )}
        {currentStep.content && typeof currentStep.content === 'string' && (
          <p className={classes.stepContent}>{currentStep.content}</p>
        )}
        <div className={classes.navBar}>
          <button
            className={classes.navPrev}
            disabled={currentIndex === 0}
            onClick={() => tour.prevStep()}
          >
            Prev
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className={classes.navSkip} onClick={() => tour.skipTour()}>
              Skip
            </button>
            <button
              className={classes.navNext}
              onClick={() => (isLastStep ? tour.endTour() : tour.nextStep())}
            >
              {isLastStep ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
