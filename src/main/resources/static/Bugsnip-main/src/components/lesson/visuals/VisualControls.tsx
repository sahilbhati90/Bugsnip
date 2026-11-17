import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface VisualControlsProps {
  label: string;
  isPlaying: boolean;
  replayAriaLabel?: string;
  onTogglePlay: () => void;
  onRestart: () => void;
  className?: string;
}

export const VisualControls: React.FC<VisualControlsProps> = ({
  label,
  isPlaying,
  replayAriaLabel,
  onTogglePlay,
  onRestart,
  className = '',
}) => {
  const restartLabel = replayAriaLabel || `Replay ${label} animation`;

  return (
    <div
      className={`flex items-center justify-between pb-3 mb-3 border-b border-[var(--color-border)] ${className}`}
    >
      <span className="font-mono text-xs uppercase tracking-wider text-[var(--color-text-muted)] truncate mr-2">
        {label}
      </span>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-pressed={!isPlaying}
          aria-label={isPlaying ? `Pause ${label} animation` : `Play ${label} animation`}
          className="inline-flex items-center justify-center p-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
        >
          {isPlaying ? <Pause size={12} strokeWidth={1.75} /> : <Play size={12} strokeWidth={1.75} />}
        </button>

        <button
          type="button"
          onClick={onRestart}
          aria-label={restartLabel}
          className="inline-flex items-center justify-center p-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
        >
          <RotateCcw size={12} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
};
