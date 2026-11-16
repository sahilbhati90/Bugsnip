import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';

interface AssignVisualProps {
  type: string;
  name: string;
  value: string;
}

export const AssignVisual: React.FC<AssignVisualProps> = ({ type, name, value }) => {
  const [animationStep, setAnimationStep] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startAnimation = () => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setAnimationStep(2);
      return;
    }

    setAnimationStep(0);
    // Step 1: Highlight code line
    timerRef.current = setTimeout(() => {
      setAnimationStep(1);
      // Step 2: Value enters and settles into box
      timerRef.current = setTimeout(() => {
        setAnimationStep(2);
      }, 350);
    }, 150);
  };

  useEffect(() => {
    startAnimation();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [type, name, value]);

  return (
    <div className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]">
      {/* Top bar: Code snippet + Replay button */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[var(--color-border)]">
        <div
          className={`font-mono text-xs sm:text-sm px-2.5 py-1 rounded-[var(--radius-control)] border transition-all duration-300 ${
            animationStep >= 1
              ? 'bg-[var(--color-surface-raised)] border-[var(--color-border-strong)] text-[var(--color-text)]'
              : 'bg-transparent border-transparent text-[var(--color-text-muted)]'
          }`}
        >
          <span className="text-[var(--color-info)] font-semibold">{type}</span>{' '}
          <span className="text-[var(--color-text)]">{name}</span> ={' '}
          <span className="text-[var(--color-accent)] font-medium">{value}</span>;
        </div>

        <button
          type="button"
          onClick={startAnimation}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-[11px] font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          aria-label="Replay assignment animation"
        >
          <RotateCcw size={12} strokeWidth={1.75} aria-hidden="true" />
          <span>Replay</span>
        </button>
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
              animationStep >= 2
                ? 'border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] shadow-none'
                : 'border-dashed border-[var(--color-border)] bg-[var(--color-canvas)]'
            }`}
          >
            {/* The stored value */}
            <div
              className={`font-mono text-xl sm:text-2xl font-semibold text-[var(--color-accent)] transition-all duration-300 ${
                animationStep >= 2
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-75 -translate-y-2'
              }`}
            >
              {value}
            </div>

            {/* Empty placeholder hint before value arrives */}
            {animationStep < 2 && (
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
