import React, { useState, useEffect, useRef } from 'react';
import { MarkdownText } from './MarkdownText';

interface StreamingTutorTurnProps {
  text: string;
  isTyping?: boolean;
  speedWordsPerSec?: number; // 3 (Slow), 4.5 (Normal), 8 (Fast)
  onTypingComplete?: () => void;
  onStartStreaming?: () => void;
}

export const StreamingTutorTurn: React.FC<StreamingTutorTurnProps> = ({
  text,
  isTyping = false,
  speedWordsPerSec = 4.5,
  onTypingComplete,
  onStartStreaming,
}) => {
  const safeText = text || '';
  if (!isTyping) {
    return <MarkdownText text={safeText} />;
  }

  return (
    <ActiveStreamingTurn
      text={safeText}
      speedWordsPerSec={speedWordsPerSec}
      onTypingComplete={onTypingComplete}
      onStartStreaming={onStartStreaming}
    />
  );
};

interface ActiveStreamingTurnProps {
  text: string;
  speedWordsPerSec: number;
  onTypingComplete?: () => void;
  onStartStreaming?: () => void;
}

const ActiveStreamingTurn: React.FC<ActiveStreamingTurnProps> = ({
  text,
  speedWordsPerSec,
  onTypingComplete,
  onStartStreaming,
}) => {
  const [phase, setPhase] = useState<'dots' | 'streaming' | 'done'>('dots');
  const [visibleWordCount, setVisibleWordCount] = useState<number>(0);

  const onTypingCompleteRef = useRef(onTypingComplete);
  onTypingCompleteRef.current = onTypingComplete;

  const onStartStreamingRef = useRef(onStartStreaming);
  onStartStreamingRef.current = onStartStreaming;

  const skipRef = useRef<boolean>(false);

  // Split text into tokenized words while preserving spacing and newlines
  const tokens = React.useMemo(() => {
    const safeText = text || '';
    // Matches whitespace/newlines or non-whitespace words
    const regex = /(\s+)/;
    const rawTokens = safeText.split(regex);
    const wordList: { word: string; isWhitespace: boolean; trailingPause: number }[] = [];

    for (let i = 0; i < rawTokens.length; i++) {
      const tok = rawTokens[i];
      if (!tok) continue;
      const isWs = /^\s+$/.test(tok);

      let trailingPause = 0;
      if (!isWs) {
        // Base delay from speed
        const baseDelay = Math.round(1000 / (speedWordsPerSec || 4.5));
        trailingPause += baseDelay;

        // Punctuation pauses
        if (/[,;:]$/.test(tok)) {
          trailingPause += 120; // 120ms after comma
        } else if (/[.?!]$/.test(tok)) {
          trailingPause += 350; // 350ms after sentence terminators
        }

        // Check if subsequent token has paragraph break (\n\n)
        const nextTok = rawTokens[i + 1];
        if (nextTok && /\n\s*\n/.test(nextTok)) {
          trailingPause += 600; // 600ms between paragraphs
        }
      }

      wordList.push({
        word: tok,
        isWhitespace: isWs,
        trailingPause,
      });
    }

    return wordList;
  }, [text, speedWordsPerSec]);

  // Actual words count (excluding pure whitespace tokens)
  const totalWords = tokens.filter((t) => !t.isWhitespace).length;

  useEffect(() => {
    // If text is empty, complete immediately
    if (!text || text.trim().length === 0) {
      setPhase('done');
      setVisibleWordCount(0);
      onTypingCompleteRef.current?.();
      return;
    }
    // Check prefers-reduced-motion
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setPhase('done');
      setVisibleWordCount(totalWords);
      onTypingCompleteRef.current?.();
      return;
    }

    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    // Phase 1: Three typing dots for 700ms
    timer = setTimeout(() => {
      if (isCancelled || skipRef.current) return;
      setPhase('streaming');
      onStartStreamingRef.current?.();

      let currentWordIdx = 0;

      const advanceWord = () => {
        if (isCancelled || skipRef.current) return;

        currentWordIdx += 1;
        setVisibleWordCount(currentWordIdx);

        if (currentWordIdx >= totalWords) {
          // Finished all words
          timer = setTimeout(() => {
            if (isCancelled || skipRef.current) return;
            setPhase('done');
            onTypingCompleteRef.current?.();
          }, 150);
          return;
        }

        // Find the timing pause for the current word
        let wordsSeen = 0;
        let pause = 220;
        for (const tok of tokens) {
          if (!tok.isWhitespace) {
            wordsSeen += 1;
            if (wordsSeen === currentWordIdx) {
              pause = tok.trailingPause;
              break;
            }
          }
        }

        timer = setTimeout(advanceWord, Math.max(50, pause));
      };

      // Start revealing first word
      advanceWord();
    }, 700);

    return () => {
      isCancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [text, totalWords, tokens]);

  // While in 'dots' phase, render three subtle bouncing dots
  if (phase === 'dots') {
    return (
      <div
        className="inline-flex items-center gap-1.5 py-1 px-1 text-[var(--color-text-muted)]"
        aria-label="Bugsnip Tutor is preparing response"
      >
        <span className="w-2 h-2 rounded-full bg-[var(--color-text-subtle)] animate-pulse" />
        <span
          className="w-2 h-2 rounded-full bg-[var(--color-text-subtle)] animate-pulse"
          style={{ animationDelay: '180ms' }}
        />
        <span
          className="w-2 h-2 rounded-full bg-[var(--color-text-subtle)] animate-pulse"
          style={{ animationDelay: '360ms' }}
        />
      </div>
    );
  }

  // If streaming is complete, render full MarkdownText
  if (phase === 'done' || visibleWordCount >= totalWords) {
    return <MarkdownText text={text} />;
  }

  // Construct partially visible text up to visibleWordCount
  let wordsIncluded = 0;
  let partialText = '';
  for (const tok of tokens) {
    if (!tok.isWhitespace) {
      if (wordsIncluded >= visibleWordCount) break;
      wordsIncluded += 1;
    }
    partialText += tok.word;
  }

  return (
    <div className="relative">
      <MarkdownText text={partialText} />
      {/* Active typing cursor */}
      <span
        className="inline-block w-1.5 h-4 ml-1 bg-[var(--color-accent)] animate-pulse rounded-xs align-middle"
        aria-hidden="true"
      />
    </div>
  );
};
