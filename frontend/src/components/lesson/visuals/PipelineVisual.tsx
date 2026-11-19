import React from 'react';
import { ArrowRight, ArrowDown, FileCode } from 'lucide-react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface Stage {
  label: string;
  caption: string;
}

interface PipelineVisualProps {
  id?: string;
  stages: Stage[];
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const PipelineVisual: React.FC<PipelineVisualProps> = ({
  id,
  stages = [],
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: stages.length,
    stepDurationMs: 800,
    initialDelayMs: 250,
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
      aria-label={`Execution pipeline ${id || ''}`}
    >
      <VisualControls
        label="Execution pipeline"
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 py-3 flex-wrap">
        {stages.map((st, index) => {
          const isReached = index <= activeStep;
          const isCurrent = index === activeStep;

          return (
            <React.Fragment key={index}>
              <div
                className={`p-3 rounded-[var(--radius-control)] border transition-all duration-300 w-full sm:w-44 flex flex-col items-center text-center ${
                  isCurrent
                    ? 'border-[var(--color-border-strong)] bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                    : isReached
                      ? 'border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-text-subtle)] opacity-40'
                }`}
              >
                <FileCode size={18} className="mb-1 text-[var(--color-text-muted)]" strokeWidth={1.5} />
                <span className="font-semibold text-xs sm:text-sm text-[var(--color-text)] mb-0.5">
                  {st.label}
                </span>
                <span className="text-[11px] font-mono text-[var(--color-text-subtle-aa)] line-clamp-2">
                  {st.caption}
                </span>
              </div>

              {index < stages.length - 1 && (
                <div
                  className={`text-[var(--color-text-muted)] transition-opacity duration-300 ${
                    index < activeStep ? 'opacity-100' : 'opacity-30'
                  }`}
                  aria-hidden="true"
                >
                  <ArrowRight size={16} className="hidden sm:block" />
                  <ArrowDown size={16} className="block sm:hidden" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
