/**
 * OnboardingTourRenderer — Tour overlay with CSS selector-based target resolution
 *
 * Renders via Portal with position:fixed, constrained to the window area
 * by setting left/top/width/height from the window's bounding rect.
 */
import { type FC, useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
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

function useTourState(steps: OnboardingTourStep[], options?: {
  onComplete?: () => void;
  onSkip?: () => void;
}) {
  const [currentStepIndex, setCurrentStepIndex] = useState<number | undefined>(undefined);
  const [isActive, setIsActive] = useState(false);

  const startTour = useCallback(() => {
    if (steps.length === 0) return;
    setCurrentStepIndex(0);
    setIsActive(true);
  }, [steps.length]);

  const endTour = useCallback(() => {
    setIsActive(false); setCurrentStepIndex(undefined);
  }, []);

  const skipTour = useCallback(() => {
    setIsActive(false); setCurrentStepIndex(undefined);
    options?.onSkip?.();
  }, [options]);

  const nextStep = useCallback(() => {
    if (currentStepIndex === undefined) return;
    if (currentStepIndex >= steps.length - 1) {
      options?.onComplete?.(); setIsActive(false); setCurrentStepIndex(undefined);
    } else {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  }, [currentStepIndex, steps.length, options]);

  const prevStep = useCallback(() => {
    if (currentStepIndex === undefined || currentStepIndex <= 0) return;
    setCurrentStepIndex(currentStepIndex - 1);
  }, [currentStepIndex]);

  const currentStep = currentStepIndex !== undefined ? steps[currentStepIndex] : undefined;
  return { currentStep, currentStepIndex, isActive, startTour, endTour, skipTour, nextStep, prevStep };
}

// Find the window element that this renderer is inside
function getWindowRect(): { left: number; top: number; width: number; height: number } {
  // Walk up from the current component — we're mounted inside the window's motion.div
  // which has data-testid="window-{content}"
  const motionEl = document.querySelector('[data-testid^="window-"]');
  if (motionEl) {
    const r = motionEl.getBoundingClientRect();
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
  const [position, setPosition] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const rafRef = useRef<number>(0);

  const tour = useTourState(steps, {
    onComplete: () => { markTourCompleted(appId); onComplete?.(); },
    onSkip: () => { onSkip?.(); },
  });

  const currentStep = tour.currentStep;
  const currentIndex = tour.currentStepIndex;
  const isActive = tour.isActive;

  useEffect(() => {
    if (shouldAutoStart && steps.length > 0) tour.startTour();
  }, []);

  // Measure target AND window position together
  const measure = useCallback(() => {
    if (!currentStep) { setPosition(null); return; }
    try {
      const el = document.querySelector(currentStep.id);
      if (!el) { setPosition(null); return; }

      const targetRect = el.getBoundingClientRect();
      const winRect = getWindowRect();

      setPosition({
        x: targetRect.left - winRect.left,
        y: targetRect.top - winRect.top,
        width: targetRect.width,
        height: targetRect.height,
      });
    } catch { setPosition(null); }
  }, [currentStep]);

  useEffect(() => {
    if (!isActive || currentIndex === undefined) { setPosition(null); return; }
    const init = setTimeout(measure, 50);
    const poll = setInterval(measure, 100);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(init); clearInterval(poll);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, currentIndex, measure]);

  useEffect(() => {
    if (!isActive || !currentStep || currentIndex === undefined) return;
    try {
      const el = document.querySelector(currentStep.id);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch {}
  }, [isActive, currentIndex]);

  if (!isActive || !currentStep || steps.length === 0) return null;

  const totalSteps = steps.length;
  const stepNumber = (currentIndex ?? 0) + 1;
  const isLastStep = (currentIndex ?? 0) >= totalSteps - 1;
  const hasTarget = position !== null;
  const winRect = getWindowRect();

  return (
    <>
      {/* OVERLAY — via Portal, constrained to window via winRect */}
      {createPortal(
        <div
          style={{
            position: 'fixed',
            left: winRect.left,
            top: winRect.top,
            width: winRect.width,
            height: winRect.height,
            zIndex: 200,
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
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
        </div>,
        document.body,
      )}

      {/* POPOVER — via separate Portal */}
      {createPortal(
        <div
          className={classes.overlayPopover}
          style={{
            top: hasTarget
              ? winRect.top + position!.y + position!.height + POPOVER_OFFSET
              : '50%',
            left: hasTarget
              ? Math.max(16, winRect.left + position!.x)
              : '50%',
            transform: hasTarget ? undefined : 'translate(-50%, -50%)',
          }}
        >
          <div className={classes.popoverHeader}>
            <span className={classes.stepCounter}>{stepNumber} / {totalSteps}</span>
            <button className={classes.closeButton} onClick={() => tour.skipTour()} aria-label="Close">✕</button>
          </div>
          {currentStep.title && typeof currentStep.title === 'string' && (
            <h4 className={classes.stepTitle}>{currentStep.title}</h4>
          )}
          {currentStep.content && typeof currentStep.content === 'string' && (
            <p className={classes.stepContent}>{currentStep.content}</p>
          )}
          <div className={classes.navBar}>
            <button className={classes.navPrev} disabled={currentIndex === 0} onClick={() => tour.prevStep()}>Prev</button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className={classes.navSkip} onClick={() => tour.skipTour()}>Skip</button>
              <button className={classes.navNext} onClick={() => (isLastStep ? tour.endTour() : tour.nextStep())}>
                {isLastStep ? 'Done' : 'Next'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
