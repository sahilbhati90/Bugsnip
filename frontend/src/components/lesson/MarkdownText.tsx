import React from 'react';

interface MarkdownTextProps {
  text: string;
  className?: string;
}

/**
 * Parses inline formatting: **bold**, *italic*, `inline code` safely into React nodes.
 */
export function renderInlineMarkdown(str: string): React.ReactNode[] {
  // Regex pattern matching:
  // 1: `code`
  // 2: **bold**
  // 3: *italic*
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = str.split(pattern);

  return parts.map((part, index) => {
    if (!part) return null;

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      const code = part.slice(1, -1);
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 mx-0.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] font-mono text-[0.875em] text-[var(--color-text)] select-text"
        >
          {code}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      const boldText = part.slice(2, -2);
      return (
        <strong key={index} className="font-semibold text-[var(--color-text)]">
          {boldText}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      const italicText = part.slice(1, -1);
      return (
        <em key={index} className="italic text-[var(--color-text)]">
          {italicText}
        </em>
      );
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

/**
 * Minimal, zero-dependency safe Markdown subset renderer:
 * - Paragraphs separated by blank lines (\n\n)
 * - Simple unordered lists (- item or * item)
 * - Inline formatting: **bold**, *italic*, `code`
 */
export const MarkdownText: React.FC<MarkdownTextProps> = ({ text, className = '' }) => {
  if (!text) return null;

  // Split into paragraphs / blocks by 2 or more newlines
  const blocks = text.split(/\n\s*\n/);

  return (
    <div className={`space-y-3.5 select-text ${className}`}>
      {blocks.map((block, blockIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        const lines = trimmed.split('\n').map((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

        if (isList) {
          return (
            <ul key={blockIdx} className="space-y-1.5 pl-5 list-disc my-2 text-[var(--color-text)]">
              {lines.map((line, lineIdx) => {
                const itemContent = line.replace(/^[-*]\s+/, '');
                return (
                  <li key={lineIdx} className="leading-[1.7]">
                    {renderInlineMarkdown(itemContent)}
                  </li>
                );
              })}
            </ul>
          );
        }

        // Regular paragraph
        return (
          <p key={blockIdx} className="leading-[1.7] text-[var(--color-text)] m-0">
            {renderInlineMarkdown(trimmed)}
          </p>
        );
      })}
    </div>
  );
};
