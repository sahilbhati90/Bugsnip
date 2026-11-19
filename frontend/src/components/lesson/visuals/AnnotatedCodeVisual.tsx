import React, { useMemo } from 'react';
import { Terminal } from 'lucide-react';
import { useVisualAnimation } from './useVisualAnimation';
import { VisualControls } from './VisualControls';

interface Part {
  text: string;
  label: string;
}

interface AnnotatedCodeVisualProps {
  language?: string;
  code: string;
  output?: string;
  parts: Part[];
  loop?: boolean;
  restMs?: number;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const AnnotatedCodeVisual: React.FC<AnnotatedCodeVisualProps> = ({
  language = 'java',
  code = '',
  output,
  parts = [],
  loop = true,
  restMs = 1800,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  // Filter valid parts and warn about unmatched ones
  const validParts = useMemo(() => {
    return parts.filter((part) => {
      const matched = code.includes(part.text);
      if (!matched && typeof window !== 'undefined') {
        console.warn(`Unmatched part text "${part.text}" in annotated-code visual`);
      }
      return matched;
    });
  }, [code, parts]);

  const maxSteps = Math.max(1, validParts.length + (output ? 1 : 0));

  const { activeStep, isPlaying, containerRef, togglePlay, restart } = useVisualAnimation({
    totalSteps: maxSteps,
    stepDurationMs: 1400,
    initialDelayMs: 250,
    loop,
    restMs,
    pauseAllAnimations,
    isCompletedSection,
  });

  const currentPart = activeStep < validParts.length ? validParts[activeStep] : null;
  const showOutput = activeStep >= validParts.length && !!output;

  // Split code according to current part
  const renderCodeWithHighlight = () => {
    if (!currentPart) {
      return <span>{code}</span>;
    }

    const index = code.indexOf(currentPart.text);
    if (index === -1) return <span>{code}</span>;

    const before = code.slice(0, index);
    const highlighted = currentPart.text;
    const after = code.slice(index + highlighted.length);

    return (
      <>
        <span>{before}</span>
        <span className="bg-[var(--color-surface-hover)] border-b-2 border-[var(--color-syntax-keyword)] text-[var(--color-text)] font-semibold px-0.5 rounded-xs transition-colors duration-200">
          {highlighted}
        </span>
        <span>{after}</span>
      </>
    );
  };

  return (
    <div
      ref={containerRef}
      className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]"
      role="region"
      aria-label="Annotated code breakdown"
    >
      <VisualControls
        label={`${language} code breakdown`}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onRestart={restart}
      />

      {/* Code Display */}
      <pre className="p-3.5 rounded-[var(--radius-control)] bg-[var(--color-canvas)] border border-[var(--color-border)] font-mono text-xs sm:text-sm text-[var(--color-text)] leading-relaxed overflow-x-auto select-text">
        <code>{renderCodeWithHighlight()}</code>
      </pre>

      {/* Annotation / Explanation Card */}
      {currentPart && (
        <div className="mt-3 p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] transition-all duration-300">
          <div className="text-[11px] font-mono font-semibold text-[var(--color-syntax-keyword)] mb-1">
            Part {activeStep + 1} of {validParts.length}: &ldquo;{currentPart.text}&rdquo;
          </div>
          <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
            {currentPart.label}
          </p>
        </div>
      )}

      {/* Output Console Box */}
      {showOutput && (
        <div className="mt-3 p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-start gap-2.5 transition-all duration-300">
          <Terminal size={15} className="text-[var(--color-syntax-string)] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-text-muted)] mb-0.5">
              Console Output
            </div>
            <div className="font-mono text-xs sm:text-sm text-[var(--color-syntax-string)] font-medium">
              {output}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
