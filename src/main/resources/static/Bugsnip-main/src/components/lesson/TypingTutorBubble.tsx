import React, { useState, useEffect, useRef } from 'react';

interface TypingTutorBubbleProps {
  text: string;
  isTyping?: boolean;
  onTypingComplete?: () => void;
}

export const TypingTutorBubble: React.FC<TypingTutorBubbleProps> = ({
  text,
  isTyping = false,
  onTypingComplete,
}) => {
  // If not typing, render text immediately with no timers
  if (!isTyping) {
    return (
      <span className="leading-relaxed whitespace-pre-wrap select-text">
        {text}
      </span>
    );
  }

  return (
    <ActiveTypingBubble
      text={text}
      onTypingComplete={onTypingComplete}
    />
  );
};

interface ActiveTypingBubbleProps {
  text: string;
  onTypingComplete?: () => void;
}

const ActiveTypingBubble: React.FC<ActiveTypingBubbleProps> = ({
  text,
  onTypingComplete,
}) => {
  const [phase, setPhase] = useState<'dots' | 'typing' | 'done'>('dots');
  const [charCount, setCharCount] = useState<number>(0);
  const onTypingCompleteRef = useRef(onTypingComplete);
  onTypingCompleteRef.current = onTypingComplete;

  useEffect(() => {
    // Check prefers-reduced-motion
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setPhase('done');
      setCharCount(text.length);
      onTypingCompleteRef.current?.();
      return;
    }

    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    // Phase 1: 3 animated dots for ~500ms
    timer = setTimeout(() => {
      if (isCancelled) return;
      setPhase('typing');

      // Phase 2: Type out at ~14ms per character
      let current = 0;
      interval = setInterval(() => {
        if (isCancelled) return;
        current += 1;
        setCharCount(current);

        if (current >= text.length) {
          if (interval) clearInterval(interval);
          // Phase 3: Short pause after typing ends, then mark done
          timer = setTimeout(() => {
            if (isCancelled) return;
            setPhase('done');
            onTypingCompleteRef.current?.();
          }, 200);
        }
      }, 14);
    }, 500);

    return () => {
      isCancelled = true;
      if (timer) clearTimeout(timer);
      if (interval) clearInterval(interval);
    };
  }, [text]);

  if (phase === 'dots') {
    return (
      <div
        className="inline-flex items-center gap-1.5 py-1 px-1"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-text-muted)] animate-pulse" />
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-text-muted)] animate-pulse [animation-delay:150ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-text-muted)] animate-pulse [animation-delay:300ms]" />
      </div>
    );
  }

  return (
    <span
      className="leading-relaxed whitespace-pre-wrap select-text"
      aria-hidden="true"
    >
      {text.slice(0, charCount)}
      {phase === 'typing' && (
        <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[var(--color-accent)] animate-pulse" />
      )}
    </span>
  );
};
