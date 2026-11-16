import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

interface RejectVisualProps {
  code: string;
  value: string;
  error: string;
}

export const RejectVisual: React.FC<RejectVisualProps> = ({ code, value, error }) => {
  const [animationStep, setAnimationStep] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startAnimation = () => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setAnimationStep(3);
      return;
    }

    setAnimationStep(0);
    // Step 1: Chip slides toward box
    timerRef.current = setTimeout(() => {
      setAnimationStep(1);
      // Step 2: Box turns error-colored and chip bounces back
      timerRef.current = setTimeout(() => {
        setAnimationStep(2);
        // Step 3: Compiler error message fades in
        timerRef.current = setTimeout(() => {
          setAnimationStep(3);
        }, 300);
      }, 400);
    }, 150);
  };

  useEffect(() => {
    startAnimation();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [code, value, error]);

  return (
    <div className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]">
      {/* Top bar: Code snippet + Replay button */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[var(--color-border)]">
        <div className="font-mono text-xs sm:text-sm px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text)]">
          {code}
        </div>

        <button
          type="button"
          onClick={startAnimation}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-[11px] font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          aria-label="Replay type mismatch rejection animation"
        >
          <RotateCcw size={12} strokeWidth={1.75} aria-hidden="true" />
          <span>Replay</span>
        </button>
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
              animationStep === 1
                ? 'translate-x-6 sm:translate-x-10 scale-105 border-[var(--color-border-strong)] bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                : animationStep >= 2
                  ? 'translate-x-0 border-[var(--color-error)] text-[var(--color-error)] bg-[var(--color-error-bg)]'
                  : 'translate-x-0 border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text)]'
            }`}
          >
            {value}
          </div>
        </div>

        {/* Arrow indicator */}
        <div className="text-[var(--color-text-subtle)] font-mono text-xs rotate-90 sm:rotate-0">
          ➔
        </div>

        {/* Int Box */}
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full px-1 mb-1 text-[11px] font-mono text-[var(--color-text-muted)]">
            <span>type: int</span>
            <span>name: price</span>
          </div>
          <div
            className={`w-32 h-16 rounded-[var(--radius-card)] border-2 flex items-center justify-center transition-all duration-300 ${
              animationStep >= 2
                ? 'border-[var(--color-error)] bg-[var(--color-error-bg)] text-[var(--color-error)]'
                : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-text-subtle)]'
            }`}
          >
            <span className="text-xs font-mono font-medium">
              {animationStep >= 2 ? 'REJECTED' : 'int only'}
            </span>
          </div>
        </div>
      </div>

      {/* Compiler Error Banner */}
      <div
        className={`mt-4 p-3 rounded-[var(--radius-control)] border transition-opacity duration-300 ${
          animationStep >= 3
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
