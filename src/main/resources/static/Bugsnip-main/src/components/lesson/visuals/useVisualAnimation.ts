import { useState, useEffect, useRef, useCallback } from 'react';

interface UseVisualAnimationOptions {
  totalSteps: number;
  stepDurationMs?: number;
  initialDelayMs?: number;
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export function useVisualAnimation({
  totalSteps,
  stepDurationMs = 500,
  initialDelayMs = 200,
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}: UseVisualAnimationOptions) {
  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [activeStep, setActiveStep] = useState<number>(() => {
    // If reduced motion or replaying a completed section, start at final step
    if (isReducedMotion || isCompletedSection) {
      return totalSteps - 1;
    }
    return 0;
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (isReducedMotion || pauseAllAnimations) return false;
    return true;
  });

  const [isManuallyPaused, setIsManuallyPaused] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInViewportRef = useRef<boolean>(true);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleNext = useCallback(
    (nextStep: number, delay: number) => {
      clearTimer();
      timerRef.current = setTimeout(() => {
        if (!isInViewportRef.current || isManuallyPaused || pauseAllAnimations) return;

        setActiveStep(nextStep);

        // Check if we reached the final step
        if (nextStep >= totalSteps - 1) {
          if (loop) {
            // Wait for restMs, then loop back to start
            scheduleNext(0, restMs);
          } else {
            setIsPlaying(false);
          }
        } else {
          scheduleNext(nextStep + 1, stepDurationMs);
        }
      }, delay);
    },
    [clearTimer, isManuallyPaused, pauseAllAnimations, loop, restMs, stepDurationMs, totalSteps]
  );

  // Viewport intersection observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        const isVisible = entry.isIntersecting;
        isInViewportRef.current = isVisible;

        if (!isVisible) {
          clearTimer();
        } else {
          // Resumed into view
          if (!isManuallyPaused && !pauseAllAnimations && !isReducedMotion) {
            setIsPlaying(true);
            scheduleNext(activeStep < totalSteps - 1 ? activeStep + 1 : 0, stepDurationMs);
          }
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [clearTimer, isManuallyPaused, pauseAllAnimations, isReducedMotion, activeStep, totalSteps, stepDurationMs, scheduleNext]);

  // Global pause all or reduced motion changes
  useEffect(() => {
    if (pauseAllAnimations || isReducedMotion) {
      clearTimer();
      setIsPlaying(false);
    } else if (!isManuallyPaused && isInViewportRef.current) {
      setIsPlaying(true);
      scheduleNext(activeStep < totalSteps - 1 ? activeStep + 1 : 0, initialDelayMs);
    }
  }, [pauseAllAnimations, isReducedMotion, isManuallyPaused, clearTimer, scheduleNext, activeStep, totalSteps, initialDelayMs]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      clearTimer();
      setIsPlaying(false);
      setIsManuallyPaused(true);
    } else {
      setIsManuallyPaused(false);
      setIsPlaying(true);
      const next = activeStep >= totalSteps - 1 ? 0 : activeStep + 1;
      scheduleNext(next, stepDurationMs);
    }
  }, [isPlaying, clearTimer, activeStep, totalSteps, scheduleNext, stepDurationMs]);

  const restart = useCallback(() => {
    clearTimer();
    setActiveStep(0);
    setIsManuallyPaused(false);
    if (!pauseAllAnimations && !isReducedMotion) {
      setIsPlaying(true);
      scheduleNext(1, stepDurationMs);
    } else {
      setIsPlaying(false);
    }
  }, [clearTimer, pauseAllAnimations, isReducedMotion, scheduleNext, stepDurationMs]);

  return {
    activeStep,
    isPlaying,
    containerRef,
    togglePlay,
    restart,
  };
}
