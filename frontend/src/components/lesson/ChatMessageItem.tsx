import React from 'react';
import { Bug, Check, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import type { ChatMessage, Doubt } from './types';
import { StreamingTutorTurn } from './StreamingTutorTurn';
import { MediaFrame } from './MediaFrame';
import { VisualRenderer } from './visuals/index';
import { QuestionCard } from './QuestionCard';
import { OpenQuestionRubric } from './OpenQuestionRubric';

interface ChatMessageItemProps {
  message: ChatMessage;
  lessonSlug?: string;
  allDoubts?: Doubt[];
  availableDoubtIds?: string[];
  speedWordsPerSec?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
  onTypingComplete?: (messageId: string) => void;
  onSelectDoubt?: (doubt: Doubt) => void;
  onCompleteSection?: () => void;
  onAnswerMCQ?: (questionId: string, correct: boolean, attempts: number, optionId: string) => void;
  onSelfAssessOpen?: (questionId: string, covered: boolean) => void;
  onReplayLesson?: () => void;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  lessonSlug,
  allDoubts = [],
  availableDoubtIds = [],
  speedWordsPerSec = 4.5,
  pauseAllAnimations = false,
  isCompletedSection = false,
  onTypingComplete,
  onSelectDoubt,
  onCompleteSection,
  onAnswerMCQ,
  onSelfAssessOpen,
  onReplayLesson,
}) => {
  // --- 1. TUTOR TURN (Human conversation, plain flowing paragraphs) ---
  if (message.type === 'tutor') {
    const isRunStart = message.isRunStart ?? true;
    const showTutorLabel = message.showTutorLabel ?? false;
    const hasMedia = !!message.media;
    const isMediaLeft = message.layout === 'left';

    return (
      <div className="w-full my-3 sm:my-4">
        {/* Header of Run: 28px Bugsnip Mark + optional "Bugsnip Tutor" label */}
        {isRunStart && (
          <div className="flex items-center gap-2.5 mb-2.5 pl-0.5">
            <div
              className="w-7 h-7 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center shrink-0 text-[var(--color-accent)] shadow-2xs"
              aria-hidden="true"
            >
              <Bug size={15} strokeWidth={1.85} />
            </div>

            {showTutorLabel ? (
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-muted)] font-medium">
                Bugsnip Tutor
              </span>
            ) : (
              <span className="sr-only">Bugsnip Tutor</span>
            )}
          </div>
        )}

        {/* Tutor Turn Content Area with 40px left gutter */}
        <div className="pl-0 sm:pl-10 w-full">
          {hasMedia && message.media ? (
            /* Split Turn: 2-column grid on desktop (45% text / 55% media), stacked on mobile with text first */
            <div
              className={`grid grid-cols-1 gap-6 items-start ${
                isMediaLeft
                  ? 'md:grid-cols-[55%_45%]'
                  : 'md:grid-cols-[45%_55%]'
              }`}
            >
              {/* Text Side (always rendered first in mobile stack) */}
              <div
                className={`text-[17px] leading-[1.7] text-[var(--color-text)] ${
                  isMediaLeft ? 'order-first md:order-last' : 'order-first'
                }`}
              >
                <StreamingTutorTurn
                  text={message.text}
                  isTyping={message.isTyping}
                  speedWordsPerSec={speedWordsPerSec}
                  onTypingComplete={() => onTypingComplete?.(message.id)}
                />
              </div>

              {/* Media Side */}
              <div
                className={`w-full ${
                  isMediaLeft ? 'order-last md:order-first' : 'order-last'
                }`}
              >
                <MediaFrame
                  media={message.media}
                  pauseAllAnimations={pauseAllAnimations}
                />
              </div>
            </div>
          ) : (
            /* Plain Text Turn: max 68 characters measure for comfortable reading */
            <div className="text-[17px] leading-[1.7] text-[var(--color-text)] max-w-[68ch]">
              <StreamingTutorTurn
                text={message.text}
                isTyping={message.isTyping}
                speedWordsPerSec={speedWordsPerSec}
                onTypingComplete={() => onTypingComplete?.(message.id)}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- 2. STANDALONE MEDIA BEAT ({ media } spanning whole lane) ---
  if (message.type === 'media_beat') {
    return (
      <div className="w-full my-4 pl-0 sm:pl-10">
        <MediaFrame
          media={message.media}
          pauseAllAnimations={pauseAllAnimations}
        />
      </div>
    );
  }

  // --- 3. STUDENT MESSAGE (Right-aligned bubble, raised surface, 12px radius, no avatar) ---
  if (message.type === 'student') {
    return (
      <div className="flex justify-end w-full my-3 sm:my-4">
        <div className="max-w-[85%] sm:max-w-[60%] ml-auto">
          <div className="p-3.5 sm:p-4 rounded-[12px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[15px] sm:text-[16px] text-[var(--color-text)] leading-[1.6] shadow-2xs">
            <span className="leading-relaxed whitespace-pre-wrap select-text inline-block">
              {message.text}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // --- 4. VISUAL MESSAGE ---
  if (message.type === 'visual') {
    return (
      <div className="w-full my-3 sm:my-4 pl-0 sm:pl-10">
        <VisualRenderer
          data={message.data}
          pauseAllAnimations={pauseAllAnimations}
          isCompletedSection={isCompletedSection}
        />
      </div>
    );
  }

  // --- 5. QUESTION MESSAGE ---
  if (message.type === 'question') {
    const q = message.question;
    return (
      <div className="w-full my-3 sm:my-4 pl-0 sm:pl-10">
        {q.type === 'mcq' ? (
          <QuestionCard
            question={q}
            lessonSlug={lessonSlug}
            isCompleted={message.status === 'answered'}
            onAnswer={(correct, attempts, optId) => {
              onAnswerMCQ?.(q.id, correct, attempts, optId);
            }}
          />
        ) : (
          <OpenQuestionRubric
            question={q}
            lessonSlug={lessonSlug}
            isCompleted={message.status === 'answered'}
            onSelfAssess={(covered) => {
              onSelfAssessOpen?.(q.id, covered);
            }}
          />
        )}
      </div>
    );
  }

  // --- 6. DOUBT GATE ---
  if (message.type === 'doubt_gate') {
    if (message.isCompleted) {
      return (
        <div className="w-full my-3 pl-0 sm:pl-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-mono text-[var(--color-text-muted)]">
            <Check size={13} className="text-[var(--color-success)]" />
            <span>Section completed</span>
          </div>
        </div>
      );
    }

    const availableDoubts = allDoubts.filter((d) =>
      availableDoubtIds.includes(d.question)
    );

    return (
      <div className="w-full my-3 pl-0 sm:pl-10 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {availableDoubts.map((doubt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectDoubt?.(doubt)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer text-left"
            >
              <span>{doubt.question}</span>
            </button>
          ))}

          {/* Primary Action Chip: No doubt, advance */}
          <button
            type="button"
            onClick={onCompleteSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] font-medium text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer shadow-xs"
          >
            <span>
              {message.isLastSection
                ? 'No doubt, continue to the assessment'
                : 'No doubt, next section'}
            </span>
            <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // --- 7. SUMMARY CARD ---
  if (message.type === 'summary') {
    const { summary } = message;
    return (
      <div className="w-full my-4 pl-0 sm:pl-10">
        <div className="p-5 sm:p-6 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4">
          <div className="flex items-center gap-2 text-[var(--color-accent)]">
            <Sparkles size={18} strokeWidth={2} aria-hidden="true" />
            <h3 className="text-sm sm:text-base font-semibold text-[var(--color-text)]">
              Chapter Summary
            </h3>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-[var(--color-text)] list-disc pl-5 leading-relaxed">
            {summary.points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>

          <div className="pt-3 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-mono text-[var(--color-text-muted)]">
              {summary.closingNote}
            </p>

            <button
              type="button"
              onClick={onReplayLesson}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>Replay chapter</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
