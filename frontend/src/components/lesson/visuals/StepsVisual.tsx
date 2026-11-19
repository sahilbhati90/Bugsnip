import React from 'react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface StepsVisualProps {
  items: string[];
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const StepsVisual: React.FC<StepsVisualProps> = ({
  items = [],
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: items.length,
    stepDurationMs: 380,
    initialDelayMs: 200,
    loop,
    restMs,
    pauseAllAnimations,
    isCompletedSection,
  });

  return (
    <div
      ref={containerRef}
      className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]"
      role="region"
      aria-label="Step-by-step process"
    >
      <VisualControls
        label="Sequence of steps"
        replayAriaLabel="Replay steps animation"
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      <ol className="space-y-2">
        {items.map((step, index) => {
          const isVisible = index <= activeStep;
          return (
            <li
              key={index}
              className={`flex items-start gap-3 p-2 rounded-[var(--radius-control)] transition-all duration-300 ${
                isVisible
                  ? 'opacity-100 translate-y-0 bg-[var(--color-surface-raised)] border border-[var(--color-border)]'
                  : 'opacity-0 -translate-y-1'
              }`}
            >
              <span className="shrink-0 w-6 h-6 rounded flex items-center justify-center font-mono text-xs bg-[var(--color-surface)] border border-[var(--color-border-strong)] text-[var(--color-text-muted)] font-medium">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-xs sm:text-sm text-[var(--color-text)] pt-0.5 leading-relaxed">
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
