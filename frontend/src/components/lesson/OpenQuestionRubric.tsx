import React, { useState, useEffect } from 'react';
import { Check, Lightbulb, CheckCircle2, ChevronRight } from 'lucide-react';
import type { OpenQuestion } from '../../types/lesson';
import { fetchCheckpointHints } from '../../lib/lessonApi';

interface OpenQuestionRubricProps {
  question: OpenQuestion;
  lessonSlug?: string;
  onSelfAssess: (covered: boolean) => void;
  onShowHint?: (label: string) => void;
  isCompleted?: boolean;
}

export const OpenQuestionRubric: React.FC<OpenQuestionRubricProps> = ({
  question,
  lessonSlug,
  onSelfAssess,
  onShowHint,
  isCompleted = false,
}) => {
  const [hintsRevealed, setHintsRevealed] = useState<number>(0);
  const [done, setDone] = useState<boolean>(isCompleted);
  const [dynamicHints, setDynamicHints] = useState<string[]>(question.rubric?.hints || []);
  const { rubric } = question;

  const activeHints = dynamicHints.length > 0 ? dynamicHints : (rubric?.hints || []);
  const totalHints = activeHints.length;

  const handleShowHint = async () => {
    if (activeHints.length === 0 && lessonSlug) {
      try {
        const res = await fetchCheckpointHints(lessonSlug, question.id);
        if (res.hints && res.hints.length > 0) {
          setDynamicHints(res.hints);
          setHintsRevealed(1);
          onShowHint?.('Show a hint');
          return;
        }
      } catch (e) {
        console.error('Failed to load hints', e);
      }
    }

    if (hintsRevealed < totalHints) {
      const nextCount = hintsRevealed + 1;
      setHintsRevealed(nextCount);
      onShowHint?.('Show a hint');
    }
  };

  const handleCovered = () => {
    setDone(true);
    onSelfAssess(true);
  };

  const handleSkipOrDone = () => {
    setDone(true);
    onSelfAssess(false);
  };

  return (
    <div
      className="w-full my-3 p-4 sm:p-5 rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4 transition-all"
      role="region"
      aria-label="Answer evaluation checklist"
    >
      {/* Title */}
      <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] uppercase tracking-wider">
            Self-check rubric
          </span>
          <span className="text-xs font-semibold text-[var(--color-text)]">
            A complete answer covers:
          </span>
        </div>
        {done && (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--color-success)]">
            <CheckCircle2 size={12} />
            Assessed
          </span>
        )}
      </div>

      {/* Must include checklist */}
      <ul className="space-y-2">
        {(rubric?.mustInclude || []).map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--color-text)] leading-relaxed">
            <span className="shrink-0 w-4 h-4 rounded bg-[var(--color-surface-raised)] border border-[var(--color-border-strong)] flex items-center justify-center mt-0.5 text-[var(--color-text-muted)]">
              <Check size={11} strokeWidth={2.5} />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {/* Author's reason */}
      {rubric?.reason && (
        <div className="p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-xs text-[var(--color-text-muted)] leading-relaxed">
          <strong className="text-[var(--color-text)] font-semibold">Why this matters: </strong>
          {rubric.reason}
        </div>
      )}

      {/* Revealed hints */}
      {hintsRevealed > 0 && (
        <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
          {activeHints.slice(0, hintsRevealed).map((hint, idx) => (
            <div
              key={idx}
              className="p-3 rounded-[var(--radius-control)] bg-[var(--color-info-bg)] border border-[var(--color-info-border)] text-xs text-[var(--color-text)] flex items-start gap-2.5 animate-in fade-in duration-200"
            >
              <Lightbulb size={14} className="text-[var(--color-info)] shrink-0 mt-0.5" />
              <div>
                <span className="font-mono text-[10px] uppercase font-semibold text-[var(--color-info)] block mb-0.5">
                  Hint {idx + 1}
                </span>
                <span className="leading-relaxed">{hint}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions / Decision Chips */}
      {!done && (
        <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)]">
          <button
            type="button"
            onClick={handleCovered}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] font-medium text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer shadow-xs"
          >
            <span>I covered it</span>
            <Check size={13} strokeWidth={2.5} />
          </button>

          {hintsRevealed < totalHints ? (
            <button
              type="button"
              onClick={handleShowHint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <Lightbulb size={13} className="text-[var(--color-text-muted)]" />
              <span>Not quite, show a hint ({hintsRevealed + 1}/{totalHints})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSkipOrDone}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <span>Continue</span>
              <ChevronRight size={13} />
            </button>
          )}

          <button
            type="button"
            onClick={handleSkipOrDone}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          >
            <span>Skip</span>
          </button>
        </div>
      )}
    </div>
  );
};
