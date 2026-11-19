import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  BookOpen,
  LayoutGrid,
} from 'lucide-react';
import type { Assessment, Section, MCQQuestion, Opt } from '../../types/lesson';
import type { ProgressStore } from './seams/progress';
import { checkAssessmentQuestion, submitAssessment } from '../../lib/lessonApi';

interface AssessmentViewProps {
  assessment: Assessment;
  sections: Section[];
  courseSlug: string;
  lessonSlug?: string;
  progressStore?: ProgressStore;
  onSelectSection: (sectionId: string) => void;
  onAssessmentCompleted?: (score: number, passed: boolean) => void;
}

interface AnswerRecord {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  explanation: string;
}

export const AssessmentView: React.FC<AssessmentViewProps> = ({
  assessment,
  sections,
  courseSlug,
  lessonSlug,
  progressStore,
  onSelectSection,
  onAssessmentCompleted,
}) => {
  const { questions: rawQuestions, bands, passScore, title } = assessment;

  const questions: MCQQuestion[] = React.useMemo(() => {
    return rawQuestions.map((rawQ) => {
      if (typeof rawQ === 'object' && rawQ !== null && 'question' in rawQ) {
        return (rawQ as { question: MCQQuestion }).question;
      }
      return rawQ as MCQQuestion;
    });
  }, [rawQuestions]);

  const [currentQIndex, setCurrentQIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>({});
  const [activeChoiceId, setActiveChoiceId] = useState<string | null>(null);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverResults, setServerResults] = useState<Record<string, { correct: boolean; selectedOptionId: string; explanation: string }> | null>(null);
  const [serverScore, setServerScore] = useState<number | null>(null);
  const [serverPassed, setServerPassed] = useState<boolean | null>(null);
  const [serverBand, setServerBand] = useState<string | null>(null);

  const currentQ: MCQQuestion | undefined = questions[currentQIndex];
  const currentAnswer = currentQ ? answers[currentQ.id] : undefined;

  const handleSelectOption = async (opt: Opt) => {
    if (currentAnswer || !currentQ || isSubmitting) return;

    setActiveChoiceId(opt.id);

    let isCorrect = opt.correct;
    let explanation = opt.explanation || '';

    if (lessonSlug && isCorrect === undefined) {
      setIsSubmitting(true);
      try {
        const checkRes = await checkAssessmentQuestion(lessonSlug, currentQ.id, opt.id);
        isCorrect = checkRes.correct;
        explanation = checkRes.explanation || '';
      } catch (e) {
        console.error('Failed to check assessment question', e);
      } finally {
        setIsSubmitting(false);
      }
    }

    const record: AnswerRecord = {
      questionId: currentQ.id,
      selectedOptionId: opt.id,
      isCorrect: !!isCorrect,
      explanation,
    };

    const nextAnswers = { ...answers, [currentQ.id]: record };
    setAnswers(nextAnswers);
  };

  const handleNext = async () => {
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(currentQIndex + 1);
      setActiveChoiceId(null);
    } else {
      // Finished all questions
      const finalAnswers = { ...answers };
      let score = Object.values(finalAnswers).filter((a) => a.isCorrect).length;
      let passed = score >= passScore;
      const sortedBands = [...bands].sort((a, b) => b.min - a.min);
      let band = sortedBands.find((b) => score >= b.min)?.label || 'Completed';
      const missedIds = questions
        .filter((q) => !finalAnswers[q.id]?.isCorrect)
        .map((q) => q.id);

      if (lessonSlug) {
        setIsSubmitting(true);
        try {
          const answersMap: Record<string, string> = {};
          Object.values(finalAnswers).forEach((a) => {
            answersMap[a.questionId] = a.selectedOptionId;
          });
          const submitRes = await submitAssessment(lessonSlug, answersMap);
          score = submitRes.score;
          passed = submitRes.passed;
          band = typeof submitRes.band === 'object' && submitRes.band?.label
            ? submitRes.band.label
            : String(submitRes.band || band);
          setServerScore(score);
          setServerPassed(passed);
          setServerBand(band);

          const resMap: Record<string, { correct: boolean; selectedOptionId: string; explanation: string }> = {};
          submitRes.results?.forEach((r) => {
            resMap[r.questionId] = r;
          });
          setServerResults(resMap);
        } catch (e) {
          console.error('Failed to submit assessment to backend', e);
        } finally {
          setIsSubmitting(false);
        }
      }

      progressStore?.record('assessment_completed', {
        score,
        total: questions.length,
        passed,
        band,
        missedQuestionIds: missedIds,
      });

      onAssessmentCompleted?.(score, passed);
      setIsFinished(true);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentQIndex(0);
    setActiveChoiceId(null);
    setServerResults(null);
    setServerScore(null);
    setServerPassed(null);
    setServerBand(null);
    setIsFinished(false);
  };

  // --- RESULTS SCREEN ---
  if (isFinished) {
    const score = serverScore !== null ? serverScore : Object.values(answers).filter((a) => a.isCorrect).length;
    const total = questions.length;
    const passed = serverPassed !== null ? serverPassed : score >= passScore;
    const sortedBands = [...bands].sort((a, b) => b.min - a.min);
    const bandLabel = serverBand || sortedBands.find((b) => score >= b.min)?.label || 'Completed';

    const missedQuestions = questions.filter((q) => !answers[q.id]?.isCorrect);
    const missedTags = new Set(missedQuestions.map((q) => q.conceptTag));

    // Deduplicated sections matching missed conceptTags
    const revisionSections = sections.filter((s) =>
      s.conceptTags.some((t) => missedTags.has(t))
    );

    return (
      <div
        className="w-full max-w-[720px] mx-auto py-8 px-4 space-y-6"
        role="region"
        aria-label="Assessment Results"
      >
        {/* Results Hero Card */}
        <div className="p-6 sm:p-8 rounded-[var(--radius-panel)] bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center mx-auto text-[var(--color-text)]">
            <Award size={24} strokeWidth={1.75} />
          </div>

          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
              {title} Results
            </div>
            <div className="text-3xl sm:text-4xl font-semibold font-mono text-[var(--color-text)]">
              {score} <span className="text-base text-[var(--color-text-muted)] font-normal">/ {total}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium border ${
                passed
                  ? 'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]'
                  : 'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning)]'
              }`}
            >
              {passed ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
              <span>{passed ? 'Passed' : 'Not yet passed'}</span>
            </span>

            <span className="px-3 py-1 rounded-full text-xs font-mono bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text)]">
              Band: {bandLabel}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-md mx-auto leading-relaxed">
            {passed
              ? 'Great job! You have demonstrated strong understanding of the core concepts in this chapter.'
              : `You scored ${score}/${total} (pass mark is ${passScore}). Review the recommendations below to solidify your understanding.`}
          </p>

          <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs sm:text-sm font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Retake assessment</span>
            </button>

            <a
              href={`/dashboard/courses/${courseSlug}`}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-xs sm:text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
            >
              <LayoutGrid size={14} />
              <span>Back to roadmap</span>
            </a>
          </div>
        </div>

        {/* Recommended Revision Sections */}
        {revisionSections.length > 0 && (
          <div className="p-5 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
              <BookOpen size={14} />
              <span>Revise these sections</span>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Based on the questions you missed, revisiting these sections will help reinforce these concepts:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {revisionSections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectSection(sec.id)}
                  className="flex items-center justify-between p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
                >
                  <span className="text-xs font-medium text-[var(--color-text)] truncate pr-2">
                    {sec.title}
                  </span>
                  <ArrowRight size={13} className="text-[var(--color-text-muted)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Missed Questions Breakdown */}
        {missedQuestions.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--color-text-muted)] px-1">
              Missed Questions ({missedQuestions.length})
            </h4>

            {missedQuestions.map((q) => {
              const rec = answers[q.id];
              const userOpt = q.options.find((o) => o.id === rec?.selectedOptionId);
              const correctOpt = q.options.find((o) => o.correct);

              return (
                <div
                  key={q.id}
                  className="p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3"
                >
                  <div className="text-xs sm:text-sm font-semibold text-[var(--color-text)] leading-snug">
                    {q.prompt}
                  </div>

                  {userOpt && (
                    <div className="p-2.5 rounded bg-[var(--color-error-bg)] border border-[var(--color-error-border)] text-xs space-y-1">
                      <div className="font-mono text-[10px] text-[var(--color-error)] uppercase font-semibold">
                        Your answer: {userOpt.text}
                      </div>
                      <div className="text-[var(--color-text-muted)]">{userOpt.explanation}</div>
                    </div>
                  )}

                  {correctOpt && (
                    <div className="p-2.5 rounded bg-[var(--color-success-bg)] border border-[var(--color-success-border)] text-xs space-y-1">
                      <div className="font-mono text-[10px] text-[var(--color-success)] uppercase font-semibold">
                        Correct answer: {correctOpt.text}
                      </div>
                      <div className="text-[var(--color-text-muted)]">{correctOpt.explanation}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- QUESTION VIEW ---
  if (!currentQ) return null;

  return (
    <div
      className="w-full max-w-[720px] mx-auto py-6 px-4 space-y-5"
      role="region"
      aria-label={`${title}: Question ${currentQIndex + 1} of ${questions.length}`}
    >
      {/* Header Indicator */}
      <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)]">
            <Award size={13} />
          </span>
          <span className="font-mono text-xs font-semibold text-[var(--color-text)]">
            {title}
          </span>
        </div>

        <div className="text-xs font-mono text-[var(--color-text-muted)]">
          Question <strong className="text-[var(--color-text)]">{currentQIndex + 1}</strong> of{' '}
          <span>{questions.length}</span>
        </div>
      </div>

      {/* Question Card */}
      <div className="p-5 sm:p-6 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4">
        <h3 className="text-sm sm:text-base font-semibold text-[var(--color-text)] leading-snug">
          {currentQ.prompt}
        </h3>

        {/* Options */}
        <div className="space-y-2" role="radiogroup" aria-label={currentQ.prompt}>
          {currentQ.options.map((opt) => {
            const isSelected = activeChoiceId === opt.id || currentAnswer?.selectedOptionId === opt.id;
            const isAnswered = !!currentAnswer;

            let btnStyles =
              'border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-[var(--color-text)]';

            if (isAnswered && isSelected) {
              if (currentAnswer.isCorrect) {
                btnStyles =
                  'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-text)]';
              } else {
                btnStyles =
                  'border-[var(--color-error-border)] bg-[var(--color-error-bg)] text-[var(--color-text)]';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isAnswered}
                onClick={() => handleSelectOption(opt)}
                className={`w-full text-left p-3.5 rounded-[var(--radius-control)] border transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] ${btnStyles}`}
              >
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 text-xs font-mono font-medium ${
                    isAnswered && isSelected
                      ? currentAnswer.isCorrect
                        ? 'border-[var(--color-success)] bg-[var(--color-success)] text-[var(--color-on-accent)]'
                        : 'border-[var(--color-error)] bg-[var(--color-error)] text-[var(--color-on-accent)]'
                      : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {isAnswered && isSelected ? (
                    currentAnswer.isCorrect ? (
                      <CheckCircle2 size={13} strokeWidth={2.5} />
                    ) : (
                      <XCircle size={13} strokeWidth={2.5} />
                    )
                  ) : (
                    <span>{opt.id.toUpperCase()}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-xs sm:text-sm leading-relaxed block">
                    {opt.text}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Short Result Line after selection */}
        {currentAnswer && (
          <div
            className={`p-3.5 rounded-[var(--radius-control)] border text-xs sm:text-sm leading-relaxed transition-all duration-300 ${
              currentAnswer.isCorrect
                ? 'bg-[var(--color-success-bg)] border-[var(--color-success-border)] text-[var(--color-success)]'
                : 'bg-[var(--color-error-bg)] border-[var(--color-error-border)] text-[var(--color-error)]'
            }`}
          >
            <div className="font-mono text-[11px] font-semibold uppercase mb-1">
              {currentAnswer.isCorrect ? '✓ Correct' : '✗ Incorrect'}
            </div>
            <div className="text-[var(--color-text)]">{currentAnswer.explanation}</div>
          </div>
        )}

        {/* Advance Button */}
        {currentAnswer && (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] font-medium text-xs sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <span>
                {currentQIndex === questions.length - 1
                  ? 'View assessment results'
                  : 'Next question'}
              </span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
