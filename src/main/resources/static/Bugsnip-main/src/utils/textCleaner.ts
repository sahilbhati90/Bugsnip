/**
 * Pure, client-side text cleaning utilities.
 * Handles Unicode, multi-byte characters, emojis, HTML stripping, and text sanitization.
 * 100% private, zero-dependency engine.
 */

export interface CleanTextOptions {
  stripHtml: boolean;
  normalizeQuotes: boolean;
  removeSpecialChars: boolean;
  keepPunctuation: boolean;
  removeTabs: boolean;
  tabMode: 'space' | 'remove';
  removeLinePadding: boolean;
  removeExtraSpaces: boolean;
  removeEmptyLines: boolean;
  collapseBlankLines: boolean;
  blankLineMode: 'single_line' | 'max_1_blank' | 'max_2_blank';
  removeDuplicateLines: boolean;
  dupCaseSensitive: boolean;
  removeAllLineBreaks: boolean;
  trimOverall: boolean;
}

export const DEFAULT_CLEAN_OPTIONS: CleanTextOptions = {
  stripHtml: false,
  normalizeQuotes: true,
  removeSpecialChars: false,
  keepPunctuation: true,
  removeTabs: true,
  tabMode: 'space',
  removeLinePadding: true,
  removeExtraSpaces: true,
  removeEmptyLines: false,
  collapseBlankLines: true,
  blankLineMode: 'max_1_blank',
  removeDuplicateLines: false,
  dupCaseSensitive: true,
  removeAllLineBreaks: false,
  trimOverall: true,
};

/**
 * 1. Strip HTML tags and decode HTML entities safely without crashing on malformed tags.
 * Converts block elements (<p>, <br>, <div>, <li>) to line breaks to preserve text layout.
 */
export function stripHtmlTags(text: string): string {
  if (!text) return '';

  let cleaned = text;

  // Convert block elements and line break tags into newlines before stripping
  cleaned = cleaned.replace(/<br\s*\/?>/gi, '\n');
  cleaned = cleaned.replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n');
  cleaned = cleaned.replace(/<(p|div|li|tr|h[1-6])\b[^>]*>/gi, '');

  // Strip all remaining HTML tags
  cleaned = cleaned.replace(/<\/?[^>]+(>|$)/gi, '');

  // Decode common HTML entities
  cleaned = cleaned
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");

  return cleaned;
}

/**
 * 2. Normalize smart/curly quotes, apostrophes, em/en dashes, and ellipsis to standard ASCII characters.
 */
export function normalizeSmartQuotes(text: string): string {
  if (!text) return '';

  return text
    .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"') // Double smart quotes “ ” „ « » -> "
    .replace(/[\u2018\u2019\u201A\u2039\u203A]/g, "'") // Single smart quotes / apostrophes ‘ ’ ‚ ‹ › -> '
    .replace(/[\u2013\u2014\u2012\u2015]/g, '-')     // Dashes — – ‒ ― -> -
    .replace(/\u2026/g, '...')                       // Ellipsis … -> ...
    .replace(/\u00A0/g, ' ');                        // Non-breaking space -> standard space
}

/**
 * 3. Remove special characters, keeping letters, numbers, whitespace, and optional basic punctuation.
 * Unicode-safe regex (/u flag) preserves international alphabets and emojis when enabled.
 */
export function removeSpecialCharacters(text: string, keepPunctuation: boolean = true): string {
  if (!text) return '';

  if (keepPunctuation) {
    // Keep letters, numbers, whitespace, and standard punctuation (. , ! ? : ; - _ ' " ( ) [ ] { } / \ @ # $ % * + =)
    return text.replace(/[^\p{L}\p{N}\s.?!,;:'"()\[\]{}\/\\@#$&*%+=_\-]/gu, '');
  }

  // Keep strictly letters, numbers, and whitespace
  return text.replace(/[^\p{L}\p{N}\s]/gu, '');
}

/**
 * 4. Remove tabs or convert tabs to single spaces.
 */
export function removeTabs(text: string, tabMode: 'space' | 'remove' = 'space'): string {
  if (!text) return '';
  const replacement = tabMode === 'space' ? ' ' : '';
  return text.replace(/\t/g, replacement);
}

/**
 * 5. Remove leading & trailing whitespace on every line.
 */
export function removeLinePadding(text: string): string {
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join('\n');
}

/**
 * 6. Collapse multiple consecutive horizontal spaces into a single space (per line).
 */
export function removeExtraSpaces(text: string): string {
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/[^\S\r\n]+/g, ' '))
    .join('\n');
}

/**
 * 7. Completely remove empty lines (lines containing zero text or only whitespace).
 */
export function removeEmptyLines(text: string): string {
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .join('\n');
}

/**
 * 8. Collapse multiple consecutive line breaks into a configured max (1 blank line, 2 blank lines, or single line break).
 */
export function collapseBlankLines(
  text: string,
  mode: 'single_line' | 'max_1_blank' | 'max_2_blank' = 'max_1_blank'
): string {
  if (!text) return '';

  if (mode === 'single_line') {
    // Collapse all consecutive newlines to a single newline (no blank lines between paragraphs)
    return text.replace(/(\r?\n\s*){2,}/g, '\n');
  }

  if (mode === 'max_2_blank') {
    // Max 2 blank lines (3 consecutive newlines)
    return text.replace(/(\r?\n\s*){4,}/g, '\n\n\n');
  }

  // Default: Max 1 blank line (2 consecutive newlines)
  return text.replace(/(\r?\n\s*){3,}/g, '\n\n');
}

/**
 * 9. Remove duplicate lines while preserving first appearance order.
 */
export function removeDuplicateLines(text: string, caseSensitive: boolean = true): string {
  if (!text) return '';

  const lines = text.split(/\r?\n/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const line of lines) {
    const key = caseSensitive ? line : line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(line);
    }
  }

  return result.join('\n');
}

/**
 * 10. Remove all line breaks (turns multi-line text into a single line joined by space).
 */
export function removeAllLineBreaks(text: string): string {
  if (!text) return '';
  return text.replace(/[\r\n]+/g, ' ');
}

/**
 * 11. Trim whitespace from the very start and end of the entire text string.
 */
export function trimOverall(text: string): string {
  if (!text) return '';
  return text.trim();
}

/**
 * Master pipeline function: Applies enabled cleaning operations in a fixed, predictable order.
 * Always cleans from original raw text to avoid cumulative double-cleaning bugs.
 */
export function cleanText(rawText: string, options: CleanTextOptions): string {
  if (!rawText) return '';

  let result = rawText;

  // Step 1: Strip HTML tags first to extract clean text content
  if (options.stripHtml) {
    result = stripHtmlTags(result);
  }

  // Step 2: Normalize smart quotes and dashes to ASCII
  if (options.normalizeQuotes) {
    result = normalizeSmartQuotes(result);
  }

  // Step 3: Remove unwanted special characters
  if (options.removeSpecialChars) {
    result = removeSpecialCharacters(result, options.keepPunctuation);
  }

  // Step 4: Convert or remove tabs
  if (options.removeTabs) {
    result = removeTabs(result, options.tabMode);
  }

  // Step 5: Trim per-line leading and trailing whitespace
  if (options.removeLinePadding) {
    result = removeLinePadding(result);
  }

  // Step 6: Collapse consecutive horizontal spaces
  if (options.removeExtraSpaces) {
    result = removeExtraSpaces(result);
  }

  // Step 7: Delete empty lines completely (if requested)
  if (options.removeEmptyLines) {
    result = removeEmptyLines(result);
  }
  // Step 8: Otherwise collapse blank lines if requested
  else if (options.collapseBlankLines) {
    result = collapseBlankLines(result, options.blankLineMode);
  }

  // Step 9: Remove duplicate lines
  if (options.removeDuplicateLines) {
    result = removeDuplicateLines(result, options.dupCaseSensitive);
  }

  // Step 10: Remove all line breaks (flatten into single line)
  if (options.removeAllLineBreaks) {
    result = removeAllLineBreaks(result);
    if (options.removeExtraSpaces) {
      result = result.replace(/[^\S\r\n]+/g, ' ');
    }
  }

  // Step 11: Trim overall start/end whitespace
  if (options.trimOverall) {
    result = trimOverall(result);
  }

  return result;
}

/**
 * Computes character savings summary string.
 * Example: "1,204 → 980 characters, saved 224 (18.6%)"
 */
export function getSavingsStats(
  origCharCount: number,
  cleanCharCount: number
): {
  origChars: number;
  cleanChars: number;
  diff: number;
  percentage: number;
  summaryText: string;
} {
  const diff = origCharCount - cleanCharCount;
  const percentage = origCharCount > 0 ? (diff / origCharCount) * 100 : 0;

  let summaryText = '';
  if (origCharCount === 0) {
    summaryText = '0 characters';
  } else if (diff > 0) {
    summaryText = `${origCharCount.toLocaleString()} → ${cleanCharCount.toLocaleString()} characters (saved ${diff.toLocaleString()}, ${percentage.toFixed(1)}%)`;
  } else if (diff < 0) {
    const added = Math.abs(diff);
    const addedPct = (added / origCharCount) * 100;
    summaryText = `${origCharCount.toLocaleString()} → ${cleanCharCount.toLocaleString()} characters (+${added.toLocaleString()} chars, +${addedPct.toFixed(1)}%)`;
  } else {
    summaryText = `${origCharCount.toLocaleString()} characters (0 changed)`;
  }

  return {
    origChars: origCharCount,
    cleanChars: cleanCharCount,
    diff,
    percentage: +percentage.toFixed(1),
    summaryText,
  };
}

export interface TextDiffLine {
  type: 'added' | 'removed' | 'unchanged';
  value: string;
}

/**
 * Line-by-line diff preview helper for visual comparison.
 */
export function generateSimpleLineDiff(original: string, cleaned: string): TextDiffLine[] {
  if (!original && !cleaned) return [];

  const origLines = original.split(/\r?\n/);
  const cleanLines = cleaned.split(/\r?\n/);

  if (original === cleaned) {
    return cleanLines.map((line) => ({ type: 'unchanged', value: line }));
  }

  const result: TextDiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < origLines.length || j < cleanLines.length) {
    if (i < origLines.length && j < cleanLines.length && origLines[i] === cleanLines[j]) {
      result.push({ type: 'unchanged', value: cleanLines[j] });
      i++;
      j++;
    } else if (j < cleanLines.length && !origLines.includes(cleanLines[j])) {
      result.push({ type: 'added', value: cleanLines[j] });
      j++;
    } else if (i < origLines.length && !cleanLines.includes(origLines[i])) {
      result.push({ type: 'removed', value: origLines[i] });
      i++;
    } else {
      if (i < origLines.length) {
        result.push({ type: 'removed', value: origLines[i] });
        i++;
      }
      if (j < cleanLines.length) {
        result.push({ type: 'added', value: cleanLines[j] });
        j++;
      }
    }
  }

  return result;
}
