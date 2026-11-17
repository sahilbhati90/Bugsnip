import React from 'react';

interface CodeVisualProps {
  language?: string;
  code: string;
}

interface Token {
  type: 'keyword' | 'type' | 'string' | 'number' | 'comment' | 'punctuation' | 'plain';
  text: string;
}

const KEYWORDS = new Set([
  'public',
  'private',
  'protected',
  'class',
  'interface',
  'enum',
  'static',
  'final',
  'void',
  'return',
  'new',
  'if',
  'else',
  'switch',
  'case',
  'default',
  'for',
  'while',
  'do',
  'break',
  'continue',
  'try',
  'catch',
  'finally',
  'throw',
  'throws',
  'import',
  'package',
  'extends',
  'implements',
  'this',
  'super',
]);

const BUILTIN_TYPES = new Set([
  'int',
  'double',
  'float',
  'boolean',
  'char',
  'byte',
  'short',
  'long',
  'String',
  'System',
  'Main',
  'Employee',
  'Student',
  'Object',
  'args',
]);

function tokenizeJava(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*")|(\b\d+(?:\.\d+)?\b)|([a-zA-Z_$][a-zA-Z0-9_$]*)|([;{}[\](),.=+*\/!<>?:-])|(\s+)|(.)/g;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(code)) !== null) {
    const [full, comment, str, num, ident, punct, space, other] = match;

    if (comment) {
      tokens.push({ type: 'comment', text: comment });
    } else if (str) {
      tokens.push({ type: 'string', text: str });
    } else if (num) {
      tokens.push({ type: 'number', text: num });
    } else if (ident) {
      if (KEYWORDS.has(ident)) {
        tokens.push({ type: 'keyword', text: ident });
      } else if (BUILTIN_TYPES.has(ident) || /^[A-Z]/.test(ident)) {
        tokens.push({ type: 'type', text: ident });
      } else {
        tokens.push({ type: 'plain', text: ident });
      }
    } else if (punct) {
      tokens.push({ type: 'punctuation', text: punct });
    } else if (space || other) {
      tokens.push({ type: 'plain', text: full });
    }
  }

  return tokens;
}

export const CodeVisual: React.FC<CodeVisualProps> = ({ language = 'java', code = '' }) => {
  const tokens = tokenizeJava(code);

  return (
    <div
      className="w-full my-3 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden"
      role="region"
      aria-label={`${language} code snippet`}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[11px] font-mono text-[var(--color-text-muted)]">
        <span>{language}</span>
      </div>

      <pre className="p-4 font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto text-[var(--color-text)]">
        <code>
          {tokens.map((tok, idx) => {
            let colorClass = 'text-[var(--color-text)]';
            if (tok.type === 'keyword') colorClass = 'text-[var(--color-syntax-keyword)] font-medium';
            else if (tok.type === 'type') colorClass = 'text-[var(--color-syntax-type)] font-medium';
            else if (tok.type === 'string') colorClass = 'text-[var(--color-syntax-string)]';
            else if (tok.type === 'number') colorClass = 'text-[var(--color-syntax-number)]';
            else if (tok.type === 'comment') colorClass = 'text-[var(--color-syntax-comment)] italic';
            else if (tok.type === 'punctuation') colorClass = 'text-[var(--color-syntax-punctuation)]';

            return (
              <span key={idx} className={colorClass}>
                {tok.text}
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
};
