import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

interface ChatInputBarProps {
  isGateOpen: boolean;
  onSubmit: (text: string) => void;
}

export const ChatInputBar: React.FC<ChatInputBarProps> = ({ isGateOpen, onSubmit }) => {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus only when gate opens on desktop (pointer: fine)
  useEffect(() => {
    if (isGateOpen) {
      const isFinePointer =
        typeof window !== 'undefined' &&
        window.matchMedia('(pointer: fine)').matches;

      if (isFinePointer) {
        inputRef.current?.focus();
      }
    }
  }, [isGateOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || !isGateOpen) return;

    onSubmit(trimmed);
    setValue('');

    // Maintain focus on fine pointer
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="w-full bg-[var(--color-surface)] border-t border-[var(--color-border)] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shrink-0 z-20">
      <div className="max-w-[720px] mx-auto w-full">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={!isGateOpen}
            placeholder={
              isGateOpen
                ? 'Type your doubt or question here...'
                : 'Doubts open after each concept'
            }
            className={`flex-1 h-9 px-3 text-xs sm:text-sm rounded-[var(--radius-control)] border transition-all ${
              isGateOpen
                ? 'bg-[var(--color-surface-raised)] border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle-aa)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]'
                : 'bg-[var(--color-canvas)] border-[var(--color-border)] text-[var(--color-text-subtle)] placeholder:text-[var(--color-text-subtle)] cursor-not-allowed select-none'
            }`}
            aria-label="Student doubt input"
          />

          <button
            type="submit"
            disabled={!isGateOpen || !value.trim()}
            className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] font-medium text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            aria-label="Send doubt"
          >
            <span>Send</span>
            <Send size={13} strokeWidth={2} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
