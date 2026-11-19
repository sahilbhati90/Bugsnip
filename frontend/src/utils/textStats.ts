/**
 * Utility functions for client-side text statistics calculation.
 * High performance & zero dependencies. Unicode & emoji safe.
 */

export interface TextStats {
  words: number;
  charsWithSpaces: number;
  charsNoSpaces: number;
  lines: number;
  sentences: number;
  paragraphs: number;
  readingTimeFormatted: string;
  readingTimeMinutes: number;
  speakingTimeFormatted: string;
  speakingTimeMinutes: number;
}

export interface WordFrequency {
  word: string;
  count: number;
  percentage: number;
}

// Comprehensive list of common English stopwords to exclude from frequency analysis
export const STOPWORDS = new Set<string>([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', "aren't", 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', "can't", 'cannot', 'could', "couldn't", 'did', "didn't", 'do', 'does', "doesn't", 'doing', "don't", 'down', 'during',
  'each', 'few', 'for', 'from', 'further', 'had', "hadn't", 'has', "hasn't", 'have', "haven't", 'having', 'he', "he'd", "he'll", "he's", 'her', 'here', "here's", 'hers', 'herself', 'him', 'himself', 'his', 'how', "how's",
  'i', "i'd", "i'll", "i'm", "i've", 'if', 'in', 'into', 'is', "isn't", 'it', "it's", 'its', 'itself',
  "let's", 'me', 'more', 'most', "mustn't", 'my', 'myself',
  'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'same', "shan't", 'she', "she'd", "she'll", "she's", 'should', "shouldn't", 'so', 'some', 'such',
  'than', 'that', "that's", 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', "there's", 'these', 'they', "they'd", "they'll", "they're", "they've", 'this', 'those', 'through', 'to', 'too',
  'under', 'until', 'up', 'very', 'was', "wasn't", 'we', "we'd", "we'll", "we're", "we've", 'were', "weren't", 'what', "what's", 'when', "when's", 'where', "where's", 'which', 'while', 'who', "who's", 'whom', 'why', "why's", 'with', "won't", 'would', "wouldn't",
  'you', "you'd", "you'll", "you're", "you've", 'your', 'yours', 'yourself', 'yourselves'
]);

/**
 * Unicode-safe character count using Spread / Array.from.
 * Standard `.length` counts UTF-16 code units, miscounting emojis (e.g. 👨‍👩‍👧‍👦 or 🚀 as 2+ chars).
 */
export function getCharacterCount(text: string): number {
  if (!text) return 0;
  return [...text].length;
}

/**
 * Counts characters excluding all whitespace characters (\s = spaces, tabs, line breaks).
 */
export function getCharacterCountNoSpaces(text: string): number {
  if (!text) return 0;
  const noWhitespace = text.replace(/\s/g, '');
  return [...noWhitespace].length;
}

/**
 * Counts words by splitting on one or more whitespace characters.
 * Handles multiple consecutive spaces/tabs/newlines cleanly without overcounting.
 */
export function getWordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Counts total lines. Empty string = 0 lines.
 */
export function getLineCount(text: string): number {
  if (!text) return 0;
  return text.split(/\r\n|\r|\n/).length;
}

/**
 * Counts sentences terminated by periods, exclamation marks, or question marks.
 * Handles trailing text gracefully.
 */
export function getSentenceCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  return sentences.length;
}

/**
 * Counts paragraphs separated by one or more blank lines (double line breaks).
 */
export function getParagraphCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\n\s*\n+/).filter((p) => p.trim().length > 0).length;
}

/**
 * Formats time in minutes and seconds based on words per minute (WPM).
 */
export function calculateTime(words: number, wpm: number): { formatted: string; minutes: number } {
  if (words === 0) return { formatted: '0 sec', minutes: 0 };
  const totalSeconds = Math.round((words / wpm) * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  let formatted = '';
  if (minutes > 0) {
    formatted += `${minutes} min `;
  }
  if (seconds > 0 || minutes === 0) {
    formatted += `${seconds} sec`;
  }
  return { formatted: formatted.trim(), minutes: +(words / wpm).toFixed(1) };
}

/**
 * Estimates reading time based on 200 WPM average.
 */
export function getReadingTime(words: number) {
  return calculateTime(words, 200);
}

/**
 * Estimates speaking time based on 130 WPM average.
 */
export function getSpeakingTime(words: number) {
  return calculateTime(words, 130);
}

/**
 * Extracts top N most frequent words excluding common stopwords.
 * Supports toggling case sensitivity.
 */
export function getTopWordFrequency(
  text: string,
  caseSensitive: boolean = false,
  topN: number = 5
): WordFrequency[] {
  if (!text.trim()) return [];

  // Match word characters, including Unicode letters and contractions (hyphens/apostrophes inside words)
  const wordRegex = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;
  const matches = text.match(wordRegex);
  if (!matches) return [];

  const counts: Record<string, { displayWord: string; count: number }> = {};
  let totalFilteredWords = 0;

  for (const rawWord of matches) {
    const lower = rawWord.toLowerCase();
    if (STOPWORDS.has(lower) || lower.length < 2) continue;

    const key = caseSensitive ? rawWord : lower;
    if (!counts[key]) {
      counts[key] = { displayWord: caseSensitive ? rawWord : lower, count: 0 };
    }
    counts[key].count += 1;
    totalFilteredWords += 1;
  }

  if (totalFilteredWords === 0) return [];

  const sorted = Object.values(counts).sort((a, b) => b.count - a.count || a.displayWord.localeCompare(b.displayWord));

  return sorted.slice(0, topN).map((item) => ({
    word: item.displayWord,
    count: item.count,
    percentage: Math.round((item.count / totalFilteredWords) * 100)
  }));
}

/**
 * Debounce helper to prevent UI lag on very large inputs (10,000+ words).
 */
export function debounce<T extends (...args: any[]) => void>(fn: T, delay: number = 150): T {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  return ((...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  }) as T;
}

/**
 * Full calculation function returning all metrics in a single pass.
 */
export function calculateAllStats(text: string, caseSensitiveFreq: boolean = false): {
  stats: TextStats;
  frequencies: WordFrequency[];
} {
  const words = getWordCount(text);
  const charsWithSpaces = getCharacterCount(text);
  const charsNoSpaces = getCharacterCountNoSpaces(text);
  const lines = getLineCount(text);
  const sentences = getSentenceCount(text);
  const paragraphs = getParagraphCount(text);
  const reading = getReadingTime(words);
  const speaking = getSpeakingTime(words);
  const frequencies = getTopWordFrequency(text, caseSensitiveFreq, 5);

  return {
    stats: {
      words,
      charsWithSpaces,
      charsNoSpaces,
      lines,
      sentences,
      paragraphs,
      readingTimeFormatted: reading.formatted,
      readingTimeMinutes: reading.minutes,
      speakingTimeFormatted: speaking.formatted,
      speakingTimeMinutes: speaking.minutes,
    },
    frequencies,
  };
}
