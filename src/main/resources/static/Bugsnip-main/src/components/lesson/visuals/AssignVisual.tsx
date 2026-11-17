import React from 'react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface AssignVisualProps {
  type: string;
  name: string;
  value: string;
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const AssignVisual: React.FC<AssignVisualProps> = ({
  type,
  name,
  value,
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: 3,
    stepDurationMs: 450,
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
      aria-label={`Variable assignment ${name}`}
    >
      <VisualControls
        label="Variable assignment"
        replayAriaLabel="Replay assignment animation"
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      {/* Code snippet banner */}
      <div className="flex items-center justify-center mb-4">
        <div
          className={`font-mono text-xs sm:text-sm px-3 py-1.5 rounded-[var(--radius-control)] border transition-all duration-300 ${
            activeStep >= 1
              ? 'bg-[var(--color-surface-raised)] border-[var(--color-border-strong)] text-[var(--color-text)]'
              : 'bg-transparent border-transparent text-[var(--color-text-muted)]'
          }`}
        >
          <span className="text-[var(--color-syntax-type)] font-semibold">{type}</span>{' '}
          <span className="text-[var(--color-text)]">{name}</span> ={' '}
          <span className="text-[var(--color-syntax-number)] font-medium">{value}</span>;
        </div>
      </div>

      {/* Memory Box Visualization */}
      <div className="flex flex-col items-center justify-center py-2">
        <div className="w-full max-w-[280px]">
          {/* Box Labels Header */}
          <div className="flex items-center justify-between px-1 mb-1.5 text-[11px] font-mono text-[var(--color-text-muted)]">
            <span>
              type: <strong className="text-[var(--color-text)] font-semibold">{type}</strong>
            </span>
            <span>
              name: <strong className="text-[var(--color-text)] font-semibold">{name}</strong>
            </span>
          </div>

          {/* Box Body */}
          <div
            className={`relative h-20 rounded-[var(--radius-card)] border-2 flex items-center justify-center transition-all duration-300 ${
              activeStep >= 2
                ? 'border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] shadow-none'
                : 'border-dashed border-[var(--color-border)] bg-[var(--color-canvas)]'
            }`}
          >
            {/* The stored value */}
            <div
              className={`font-mono text-xl sm:text-2xl font-semibold text-[var(--color-syntax-number)] transition-all duration-300 ${
                activeStep >= 2
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-75 -translate-y-2'
              }`}
            >
              {value}
            </div>

            {/* Empty placeholder hint before value arrives */}
            {activeStep < 2 && (
              <span className="text-xs font-mono text-[var(--color-text-subtle)] select-none">
                empty slot
              </span>
            )}
          </div>

          <div className="text-center mt-2">
            <span className="text-[11px] font-mono text-[var(--color-text-subtle-aa)]">
              memory box: {name}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
