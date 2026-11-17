import React from 'react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface JdkJreJvmVisualProps {
  note?: string;
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const JdkJreJvmVisual: React.FC<JdkJreJvmVisualProps> = ({
  note,
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: 3,
    stepDurationMs: 600,
    initialDelayMs: 250,
    loop,
    restMs,
    pauseAllAnimations,
    isCompletedSection,
  });

  const revealLevel = activeStep + 1; // 1, 2, 3

  return (
    <div
      ref={containerRef}
      className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]"
      role="region"
      aria-label="Nested relationship of JDK, JRE, and JVM"
    >
      <VisualControls
        label="Architecture: JDK ➔ JRE ➔ JVM"
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      {/* Outer Box: JDK */}
      <div
        className={`p-4 rounded-[var(--radius-panel)] border-2 transition-all duration-300 ${
          revealLevel >= 1
            ? 'border-[var(--color-border-strong)] bg-[var(--color-surface-raised)]/50'
            : 'border-dashed border-[var(--color-border)] opacity-30'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
          <div className="font-mono text-sm font-semibold text-[var(--color-text)]">
            JDK <span className="text-xs font-normal text-[var(--color-text-muted)]">(Java Development Kit)</span>
          </div>
          <div className="text-[11px] font-mono text-[var(--color-syntax-keyword)]">
            Development Tools: javac, java launcher, debugger
          </div>
        </div>

        {/* Middle Box: JRE */}
        <div
          className={`p-4 rounded-[var(--radius-card)] border-2 transition-all duration-300 ${
            revealLevel >= 2
              ? 'border-[var(--color-border-strong)] bg-[var(--color-surface)]'
              : 'border-dashed border-[var(--color-border)] opacity-20'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
            <div className="font-mono text-sm font-semibold text-[var(--color-text)]">
              JRE <span className="text-xs font-normal text-[var(--color-text-muted)]">(Java Runtime Environment)</span>
            </div>
            <div className="text-[11px] font-mono text-[var(--color-syntax-string)]">
              Runtime Libraries & Class Loading
            </div>
          </div>

          {/* Inner Box: JVM */}
          <div
            className={`p-4 rounded-[var(--radius-control)] border-2 transition-all duration-300 ${
              revealLevel >= 3
                ? 'border-[var(--color-info-border)] bg-[var(--color-surface-raised)]'
                : 'border-dashed border-[var(--color-border)] opacity-20'
            }`}
          >
            <div className="font-mono text-sm font-semibold text-[var(--color-info)] mb-1.5">
              JVM <span className="text-xs font-normal text-[var(--color-text-muted)]">(Java Virtual Machine)</span>
            </div>
            <div className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Bytecode execution, memory management, and garbage collection. Platform-specific execution engine.
            </div>
          </div>
        </div>
      </div>

      {note && (
        <p className="mt-3 text-xs text-[var(--color-text-subtle-aa)] italic leading-relaxed">
          {note}
        </p>
      )}
    </div>
  );
};
