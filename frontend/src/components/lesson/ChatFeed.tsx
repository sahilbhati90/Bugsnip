import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowDown } from 'lucide-react';
import type { ChatMessage, Doubt } from './types';
import { ChatMessageItem } from './ChatMessageItem';
import { LessonErrorBoundary } from './LessonErrorBoundary';

interface ChatFeedProps {
  messages: ChatMessage[];
  lessonSlug?: string;
  allDoubts: Doubt[];
  availableDoubtIds: string[];
  liveAnnouncement: string;
  speedWordsPerSec?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
  onTypingComplete: (messageId: string) => void;
  onSelectDoubt: (doubt: Doubt) => void;
  onCompleteSection: () => void;
  onAnswerMCQ: (questionId: string, correct: boolean, attempts: number, optionId: string) => void;
  onSelfAssessOpen: (questionId: string, covered: boolean) => void;
  onReplayLesson?: () => void;
}

export const ChatFeed: React.FC<ChatFeedProps> = ({
  messages,
  lessonSlug,
  allDoubts,
  availableDoubtIds,
  liveAnnouncement,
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
  const feedRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const [isScrolledUp, setIsScrolledUp] = useState<boolean>(false);
  const isAtBottomRef = useRef<boolean>(true);

  // Monitor user scroll position to avoid yanking if user scrolled up
  const handleScroll = useCallback(() => {
    const el = feedRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceToBottom < 120;
    isAtBottomRef.current = atBottom;
    setIsScrolledUp(!atBottom);
  }, []);

  const scrollToBottom = useCallback(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: 'smooth',
    });
    setIsScrolledUp(false);
  }, []);

  // Auto-scroll when messages update, only if user was already at or near bottom
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;

    if (isAtBottomRef.current) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  return (
    <div
      ref={feedRef}
      onScroll={handleScroll}
      className="relative flex-1 w-full overflow-y-auto px-4 sm:px-6 py-6 focus:outline-none"
      tabIndex={-1}
      aria-label="Chat conversation feed"
    >
      {/* Screen Reader Live Region for full message announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Main Lane: max-w-[1280px], centered, with 24px gutters (16px on mobile) */}
      <div className="max-w-[1280px] mx-auto w-full flex flex-col space-y-2">
        {messages.map((msg) => (
          <LessonErrorBoundary
            key={msg.id}
            isTurnLevel
            nodeId={msg.id}
            nodeType={msg.type}
          >
            <ChatMessageItem
              message={msg}
              lessonSlug={lessonSlug}
              allDoubts={allDoubts}
              availableDoubtIds={availableDoubtIds}
              speedWordsPerSec={speedWordsPerSec}
              pauseAllAnimations={pauseAllAnimations}
              isCompletedSection={isCompletedSection}
              onTypingComplete={onTypingComplete}
              onSelectDoubt={onSelectDoubt}
              onCompleteSection={onCompleteSection}
              onAnswerMCQ={onAnswerMCQ}
              onSelfAssessOpen={onSelfAssessOpen}
              onReplayLesson={onReplayLesson}
            />
          </LessonErrorBoundary>
        ))}
        <div ref={bottomAnchorRef} aria-hidden="true" className="h-4" />
      </div>

      {/* Floating "Jump to latest" button when user has scrolled up */}
      {isScrolledUp && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Jump to latest message"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border-strong)] text-xs font-mono text-[var(--color-text)] shadow-lg hover:bg-[var(--color-surface-hover)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <ArrowDown size={13} strokeWidth={2} />
          <span>Jump to latest</span>
        </button>
      )}
    </div>
  );
};
