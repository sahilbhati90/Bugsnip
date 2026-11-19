import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface RejectVisualProps {
  code: string;
  value: string;
  error: string;
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const RejectVisual: React.FC<RejectVisualProps> = ({
  code,
  value,
  error,
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: 4,
    stepDurationMs: 400,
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
      aria-label="Type mismatch rejection"
    >
      <VisualControls
        label="Type mismatch rejection"
        replayAriaLabel="Replay type mismatch rejection animation"
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      {/* Code snippet banner */}
      <div className="flex items-center justify-center mb-4">
        <div className="font-mono text-xs sm:text-sm px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text)]">
          {code}
        </div>
      </div>

      {/* Animation Stage: Chip trying to enter box */}
      <div className="py-3 px-2 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8">
        {/* Value Chip */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-mono text-[var(--color-text-muted)] mb-1">
            value: double
          </span>
          <div
            className={`px-4 py-2 rounded-[var(--radius-control)] font-mono text-sm font-semibold border transition-transform duration-300 ${
              activeStep === 1
                ? 'translate-x-6 sm:translate-x-10 scale-105 border-[var(--color-border-strong)] bg-[var(--color-surface-hover)] text-[var(--color-syntax-number)]'
                : activeStep >= 2
                  ? 'translate-x-0 border-[var(--color-error)] text-[var(--color-error)] bg-[var(--color-error-bg)]'
                  : 'translate-x-0 border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-syntax-number)]'
            }`}
          >
            {value}
          </div>
        </div>

        {/* Arrow indicator */}
        <div className="text-[var(--color-text-subtle)] font-mono text-xs rotate-90 sm:rotate-0" aria-hidden="true">
          ➔
        </div>

        {/* Int Box */}
        <div className="flex flex-col items-center w-40 sm:w-44">
          <div className="flex items-center justify-between w-full px-2 mb-1.5 text-[11px] font-mono text-[var(--color-text-muted)] gap-3">
            <span>
              type: <strong className="text-[var(--color-text)] font-semibold">int</strong>
            </span>
            <span>
              name: <strong className="text-[var(--color-text)] font-semibold">price</strong>
            </span>
          </div>
          <div
            className={`w-full h-16 rounded-[var(--radius-card)] border-2 flex items-center justify-center transition-all duration-300 ${
              activeStep >= 2
                ? 'border-[var(--color-error)] bg-[var(--color-error-bg)] text-[var(--color-error)]'
                : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-text-subtle)]'
            }`}
          >
            <span className="text-xs font-mono font-medium">
              {activeStep >= 2 ? 'REJECTED' : 'int only'}
            </span>
          </div>
        </div>
      </div>

      {/* Compiler Error Banner */}
      <div
        className={`mt-4 p-3 rounded-[var(--radius-control)] border transition-opacity duration-300 ${
          activeStep >= 3
            ? 'opacity-100 bg-[var(--color-error-bg)] border-[var(--color-error-border)]'
            : 'opacity-0 pointer-events-none'
        }`}
        aria-live="polite"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle
            size={16}
            className="text-[var(--color-error)] shrink-0 mt-0.5"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="font-mono text-xs text-[var(--color-error-text)] leading-relaxed break-all">
            {error}
          </div>
        </div>
      </div>
    </div>
  );
};
