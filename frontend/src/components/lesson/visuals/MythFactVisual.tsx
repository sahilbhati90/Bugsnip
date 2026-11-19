import React, { useState } from 'react';
import { HelpCircle, CheckCircle2 } from 'lucide-react';

interface MythFactItem {
  myth: string;
  fact: string;
}

interface MythFactVisualProps {
  items: MythFactItem[];
  initiallyRevealed?: boolean;
}

export const MythFactVisual: React.FC<MythFactVisualProps> = ({
  items = [],
  initiallyRevealed = false,
}) => {
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(() => {
    if (initiallyRevealed) {
      return new Set(items.map((_, i) => i));
    }
    return new Set<number>();
  });

  const toggleReveal = (index: number) => {
    setRevealedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const revealAll = () => {
    setRevealedIndices(new Set(items.map((_, i) => i)));
  };

  return (
    <div
      className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3"
      role="region"
      aria-label="Common myths and facts"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)]">
        <span className="font-mono text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
          Myths vs. Facts
        </span>
        {revealedIndices.size < items.length && (
          <button
            type="button"
            onClick={revealAll}
            className="text-[11px] font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text)] underline cursor-pointer"
          >
            Reveal all
          </button>
        )}
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const isRevealed = revealedIndices.has(idx);

          return (
            <div
              key={idx}
              className="p-3.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] space-y-2.5"
            >
              {/* Myth row */}
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[var(--color-error-bg)] text-[var(--color-error)] border border-[var(--color-error-border)] uppercase tracking-wide">
                  <HelpCircle size={11} />
                  Myth
                </span>
                <p className="text-xs sm:text-sm text-[var(--color-text)] font-medium leading-relaxed">
                  {item.myth}
                </p>
              </div>

              {/* Fact row or Reveal Button */}
              {isRevealed ? (
                <div className="pt-2 border-t border-[var(--color-border)] flex items-start gap-2.5 transition-all duration-300">
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[var(--color-success-bg)] text-[var(--color-success)] border border-[var(--color-success-border)] uppercase tracking-wide">
                    <CheckCircle2 size={11} />
                    Fact
                  </span>
                  <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {item.fact}
                  </p>
                </div>
              ) : (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => toggleReveal(idx)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
                  >
                    <span>Reveal fact</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
