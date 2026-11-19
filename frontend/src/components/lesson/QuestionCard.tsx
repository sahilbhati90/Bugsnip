import React, { useState } from 'react';
import { CheckCircle2, XCircle, HelpCircle, ArrowRight } from 'lucide-react';
import type { MCQQuestion, Opt } from '../../types/lesson';
import { checkMcqAnswer } from '../../lib/lessonApi';

interface QuestionCardProps {
  question: MCQQuestion;
  lessonSlug?: string;
  onAnswer: (correct: boolean, attempts: number, optionId: string) => void;
  isCompleted?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  lessonSlug,
  onAnswer,
  isCompleted = false,
}) => {
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<number>(0);
  const [showAnswerForced, setShowAnswerForced] = useState<boolean>(false);
  const [done, setDone] = useState<boolean>(isCompleted);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  // Server-supplied state
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean | null>(null);
  const [selectedExplanation, setSelectedExplanation] = useState<string>('');
  const [revealedCorrectOptId, setRevealedCorrectOptId] = useState<string | null>(null);
  const [revealedExplanation, setRevealedExplanation] = useState<string>('');

  const selectedOpt = question.options.find((o) => o.id === selectedOptId);
  const correctOpt = question.options.find((o) => o.correct);

  const handleSelect = async (opt: Opt) => {
    if (done || isChecking) return;

    setSelectedOptId(opt.id);

    if (lessonSlug) {
      setIsChecking(true);
      try {
        const res = await checkMcqAnswer(lessonSlug, question.id, opt.id, false);
        const newAttempts = res.attempts ?? (attempts + 1);
        setAttempts(newAttempts);
        setIsCurrentCorrect(res.correct);
        setSelectedExplanation(res.explanation || '');

        if (res.correct) {
          setDone(true);
          onAnswer(true, newAttempts, opt.id);
        }
      } catch (err) {
        console.error('Failed to check MCQ answer', err);
      } finally {
        setIsChecking(false);
      }
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      setIsCurrentCorrect(!!opt.correct);
      setSelectedExplanation(opt.explanation || '');

      if (opt.correct) {
        setDone(true);
        onAnswer(true, newAttempts, opt.id);
      }
    }
  };

  const handleShowAnswer = async () => {
    if (isChecking) return;

    if (lessonSlug) {
      setIsChecking(true);
      try {
        const res = await checkMcqAnswer(lessonSlug, question.id, null, true);
        if (res.correctOptionId) {
          setRevealedCorrectOptId(res.correctOptionId);
          setRevealedExplanation(res.explanation || '');
          setShowAnswerForced(true);
          setDone(true);
          onAnswer(false, attempts, res.correctOptionId);
        }
      } catch (err) {
        console.error('Failed to reveal answer', err);
      } finally {
        setIsChecking(false);
      }
    } else {
      setShowAnswerForced(true);
      setDone(true);
      if (correctOpt) {
        setSelectedOptId(correctOpt.id);
        setRevealedCorrectOptId(correctOpt.id);
        setRevealedExplanation(correctOpt.explanation || '');
      }
      onAnswer(false, attempts, correctOpt?.id || '');
    }
  };

  return (
    <div
      className="w-full my-3 p-4 sm:p-5 rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4"
      role="region"
      aria-label={`Question: ${question.prompt}`}
    >
      {/* Header Badge & Prompt */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] uppercase tracking-wider">
            <HelpCircle size={11} />
            Question
          </span>
          {done && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--color-success)]">
              <CheckCircle2 size={12} />
              Answered
            </span>
          )}
        </div>
        <h3 className="text-sm sm:text-base font-semibold text-[var(--color-text)] leading-snug">
          {question.prompt}
        </h3>
      </div>

      {/* Options Radio Group */}
      <div
        className="space-y-2"
        role="radiogroup"
        aria-label={question.prompt}
      >
        {question.options.map((opt) => {
          const isSelected = selectedOptId === opt.id;
          const isCorrect = isCurrentCorrect !== null && isSelected ? isCurrentCorrect : !!opt.correct;
          const isRevealedAnswer = showAnswerForced && (revealedCorrectOptId === opt.id || opt.correct);

          let btnStyles =
            'border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-[var(--color-text)]';

          if (isSelected) {
            if (isCorrect) {
              btnStyles =
                'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-text)]';
            } else {
              btnStyles =
                'border-[var(--color-error-border)] bg-[var(--color-error-bg)] text-[var(--color-text)]';
            }
          } else if (isRevealedAnswer) {
            btnStyles =
              'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-text)]';
          }

          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={done}
              onClick={() => handleSelect(opt)}
              className={`w-full text-left p-3 rounded-[var(--radius-control)] border transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] ${btnStyles}`}
            >
              {/* Radio Indicator */}
              <div
                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 text-xs font-mono font-medium ${
                  isSelected && isCorrect
                    ? 'border-[var(--color-success)] bg-[var(--color-success)] text-[var(--color-on-accent)]'
                    : isSelected && !isCorrect
                      ? 'border-[var(--color-error)] bg-[var(--color-error)] text-[var(--color-on-accent)]'
                      : isRevealedAnswer
                        ? 'border-[var(--color-success)] bg-[var(--color-success)] text-[var(--color-on-accent)]'
                        : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-text-muted)]'
                }`}
              >
                {isSelected && isCorrect ? (
                  <CheckCircle2 size={13} strokeWidth={2.5} />
                ) : isSelected && !isCorrect ? (
                  <XCircle size={13} strokeWidth={2.5} />
                ) : isRevealedAnswer ? (
                  <CheckCircle2 size={13} strokeWidth={2.5} />
                ) : (
                  <span>{opt.id.toUpperCase()}</span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <span className="text-xs sm:text-sm leading-relaxed block">
                  {opt.text}
                </span>

                {/* Option Explanation after choice */}
                {(isSelected || isRevealedAnswer) && (
                  <p
                    className={`mt-2 text-xs leading-relaxed pt-2 border-t ${
                      isCorrect || isRevealedAnswer
                        ? 'border-[var(--color-success-border)] text-[var(--color-success)]'
                        : 'border-[var(--color-error-border)] text-[var(--color-error)]'
                    }`}
                  >
                    {isRevealedAnswer
                      ? (revealedExplanation || opt.explanation)
                      : (selectedExplanation || opt.explanation)}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Show Answer option after 2 wrong attempts */}
      {!done && attempts >= 2 && selectedOpt && (isCurrentCorrect === false || !selectedOpt.correct) && (
        <div className="pt-2 flex items-center justify-between border-t border-[var(--color-border)]">
          <span className="text-xs text-[var(--color-text-muted)]">
            Tried {attempts} times?
          </span>
          <button
            type="button"
            onClick={handleShowAnswer}
            disabled={isChecking}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          >
            <span>Show the answer</span>
            <ArrowRight size={13} />
          </button>
        </div>
      )}
    </div>
  );
};
