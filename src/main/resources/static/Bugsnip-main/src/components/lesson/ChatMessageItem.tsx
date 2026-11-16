import React from 'react';
import { Bot, User, Check, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import type { ChatMessage, Doubt, LessonSummary, VisualBeat } from './types';
import { TypingTutorBubble } from './TypingTutorBubble';
import { AssignVisual } from './visuals/AssignVisual';
import { RejectVisual } from './visuals/RejectVisual';
import { TableVisual } from './visuals/TableVisual';
import { BoxesVisual } from './visuals/BoxesVisual';

interface ChatMessageItemProps {
  message: ChatMessage;
  allDoubts?: Doubt[];
  availableDoubtIds?: string[];
  onTypingComplete?: (messageId: string) => void;
  onSelectDoubt?: (doubt: Doubt) => void;
  onCompleteConcept?: () => void;
  onReplayLesson?: () => void;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  allDoubts = [],
  availableDoubtIds = [],
  onTypingComplete,
  onSelectDoubt,
  onCompleteConcept,
  onReplayLesson,
}) => {
  if (message.type === 'tutor') {
    return (
      <div className="flex items-start gap-3 w-full my-2">
        {/* Tutor Avatar */}
        <div
          className="w-7 h-7 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center shrink-0 mt-0.5 text-[var(--color-text-muted)]"
          aria-hidden="true"
        >
          <Bot size={14} strokeWidth={1.5} />
        </div>

        {/* Tutor Bubble */}
        <div className="flex-1 max-w-[85%] sm:max-w-[78%]">
          <div className="p-3.5 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-[var(--color-text)] leading-relaxed shadow-none">
            <TypingTutorBubble
              text={message.text}
              isTyping={message.isTyping}
              onTypingComplete={() => onTypingComplete?.(message.id)}
            />
          </div>
        </div>
      </div>
    );
  }

  if (message.type === 'student') {
    return (
      <div className="flex items-start justify-end gap-3 w-full my-2">
        {/* Student Bubble (Neutral surface, not accent) */}
        <div className="max-w-[85%] sm:max-w-[78%]">
          <div className="p-3.5 rounded-[var(--radius-card)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-sm text-[var(--color-text)] leading-relaxed text-right">
            <span className="leading-relaxed whitespace-pre-wrap select-text text-left inline-block">
              {message.text}
            </span>
          </div>
        </div>

        {/* Student Avatar */}
        <div
          className="w-7 h-7 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center shrink-0 mt-0.5 text-[var(--color-text-muted)]"
          aria-hidden="true"
        >
          <User size={14} strokeWidth={1.5} />
        </div>
      </div>
    );
  }

  if (message.type === 'visual') {
    const visual = message.data;
    return (
      <div className="w-full my-2 pl-10 pr-2">
        {visual.visual === 'assign' && (
          <AssignVisual
            type={visual.type}
            name={visual.name}
            value={visual.value}
          />
        )}
        {visual.visual === 'reject' && (
          <RejectVisual
            code={visual.code}
            value={visual.value}
            error={visual.error}
          />
        )}
        {visual.visual === 'table' && <TableVisual rows={visual.rows} />}
        {visual.visual === 'boxes' && <BoxesVisual boxes={visual.boxes} />}
      </div>
    );
  }

  if (message.type === 'doubt_gate') {
    if (message.isCompleted) {
      return (
        <div className="w-full my-3 pl-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-mono text-[var(--color-text-muted)]">
            <Check size={13} className="text-[var(--color-success)]" />
            <span>Concept completed</span>
          </div>
        </div>
      );
    }

    const availableDoubts = allDoubts.filter((d) =>
      availableDoubtIds.includes(d.id)
    );

    return (
      <div className="w-full my-3 pl-10 pr-2 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {availableDoubts.map((doubt) => (
            <button
              key={doubt.id}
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
            onClick={onCompleteConcept}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] font-medium text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          >
            <span>
              {message.isLastConcept ? 'No doubt, finish lesson' : 'No doubt, next concept'}
            </span>
            <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (message.type === 'summary') {
    const { summary } = message;
    return (
      <div className="w-full my-4 pl-10 pr-2">
        <div className="p-5 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4">
          <div className="flex items-center gap-2 text-[var(--color-accent)]">
            <Sparkles size={18} strokeWidth={2} aria-hidden="true" />
            <h3 className="text-sm sm:text-base font-semibold text-[var(--color-text)]">
              Lesson Summary
            </h3>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-[var(--color-text)] list-disc pl-5 leading-relaxed">
            {summary.points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>

          <div className="pt-2 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-mono text-[var(--color-text-muted)]">
              {summary.closingNote}
            </p>

            <button
              type="button"
              onClick={onReplayLesson}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>Replay lesson</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
