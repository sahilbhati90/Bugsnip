import React from 'react';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface FlowVisualProps {
  id?: string;
  nodes: string[];
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const FlowVisual: React.FC<FlowVisualProps> = ({
  id,
  nodes = [],
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: nodes.length,
    stepDurationMs: 650,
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
      aria-label={`Flow diagram ${id || ''}`}
    >
      <VisualControls
        label="Flow diagram"
        replayAriaLabel="Replay flow animation"
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 py-2 flex-wrap">
        {nodes.map((node, index) => {
          const isReached = index <= activeStep;
          const isCurrent = index === activeStep;

          return (
            <React.Fragment key={index}>
              <div
                className={`px-3 py-2.5 rounded-[var(--radius-control)] text-xs sm:text-sm font-medium transition-all duration-300 border text-center ${
                  isCurrent
                    ? 'border-[var(--color-border-strong)] bg-[var(--color-surface-hover)] text-[var(--color-text)] shadow-sm'
                    : isReached
                      ? 'border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-text-subtle)] opacity-40'
                }`}
              >
                <span>{node}</span>
              </div>

              {index < nodes.length - 1 && (
                <div
                  className={`text-[var(--color-text-muted)] transition-opacity duration-300 ${
                    index < activeStep ? 'opacity-100' : 'opacity-30'
                  }`}
                  aria-hidden="true"
                >
                  <ArrowRight size={14} className="hidden sm:block" />
                  <ArrowDown size={14} className="block sm:hidden" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
