import React, { useEffect, useRef, useCallback } from 'react';
import type { ChatMessage, Doubt } from './types';
import { ChatMessageItem } from './ChatMessageItem';

interface ChatFeedProps {
  messages: ChatMessage[];
  allDoubts: Doubt[];
  availableDoubtIds: string[];
  liveAnnouncement: string;
  onTypingComplete: (messageId: string) => void;
  onSelectDoubt: (doubt: Doubt) => void;
  onCompleteConcept: () => void;
  onReplayLesson: () => void;
}

export const ChatFeed: React.FC<ChatFeedProps> = ({
  messages,
  allDoubts,
  availableDoubtIds,
  liveAnnouncement,
  onTypingComplete,
  onSelectDoubt,
  onCompleteConcept,
  onReplayLesson,
}) => {
  const feedRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef<boolean>(true);

  // Monitor user scroll position to avoid yanking if user scrolled up
  const handleScroll = useCallback(() => {
    const el = feedRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isAtBottomRef.current = distanceToBottom < 100;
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
      className="flex-1 w-full overflow-y-auto px-4 py-6 focus:outline-none"
      tabIndex={-1}
      aria-label="Chat conversation feed"
    >
      {/* Screen Reader Live Region for full message announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="max-w-[720px] mx-auto w-full flex flex-col space-y-1">
        {messages.map((msg) => (
          <ChatMessageItem
            key={msg.id}
            message={msg}
            allDoubts={allDoubts}
            availableDoubtIds={availableDoubtIds}
            onTypingComplete={onTypingComplete}
            onSelectDoubt={onSelectDoubt}
            onCompleteConcept={onCompleteConcept}
            onReplayLesson={onReplayLesson}
          />
        ))}
      </div>
    </div>
  );
};
