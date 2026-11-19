/**
 * Pure, independently testable client-side case conversion utilities.
 * Handles Unicode, emojis, numbers, and existing case formats gracefully.
 */

export type CaseType =
  | 'uppercase'
  | 'lowercase'
  | 'sentence'
  | 'title'
  | 'capitalized'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'screaming_snake'
  | 'kebab'
  | 'alternating'
  | 'inverse';

export interface CaseOption {
  id: CaseType;
  label: string;
  example: string;
  description: string;
  convert: (text: string) => string;
}

/**
 * Splits text into individual words for programming identifier conversions.
 * Handles camelCase, PascalCase, snake_case, kebab-case, space-separated,
 * numbers, and Unicode letters (\p{L}).
 */
export function tokenizeWords(text: string): string[] {
  if (!text || !text.trim()) return [];

  // 1. Insert space before uppercase letters preceded by lowercase or numbers (e.g. helloWorld -> hello World)
  let cleaned = text.replace(/([\p{Ll}\p{Nd}])([\p{Lu}])/gu, '$1 $2');

  // 2. Insert space between acronym and titlecase (e.g. HTMLParser -> HTML Parser)
  cleaned = cleaned.replace(/([\p{Lu}]+)([\p{Lu}][\p{Ll}])/gu, '$1 $2');

  // 3. Replace all non-letter and non-number characters with spaces
  cleaned = cleaned.replace(/[^\p{L}\p{N}]+/gu, ' ');

  // 4. Split by spaces and filter out empty tokens
  return cleaned.trim().split(/\s+/).filter(Boolean);
}

/**
 * 1. UPPERCASE: Converts all letters to uppercase.
 */
export function toUppercase(text: string): string {
  if (!text) return '';
  return text.toUpperCase();
}

/**
 * 2. lowercase: Converts all letters to lowercase.
 */
export function toLowercase(text: string): string {
  if (!text) return '';
  return text.toLowerCase();
}

/**
 * 3. Sentence case: Capitalizes the first letter of each sentence, rest lowercase.
 * Preserves newlines, spaces, and punctuation.
 */
export function toSentenceCase(text: string): string {
  if (!text) return '';
  return text.toLowerCase().replace(/(^\s*|[.!?][\s"'`()\[\]\{\}]+|[\r\n]+\s*)([\p{L}\p{N}])/gu, (match, prefix, char) => {
    return prefix + char.toUpperCase();
  });
}

/**
 * List of minor English words to keep lowercase in Title Case unless at sentence start/end.
 */
const SMALL_WORDS = new Set([
  'a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to',
  'from', 'by', 'with', 'of', 'in', 'as', 'is', 'via', 'into', 'onto'
]);

/**
 * 4. Title Case: Capitalizes major words, keeping minor words (a, an, the, etc.) lowercase
 * unless they are the first or last word of a line.
 */
export function toTitleCase(text: string): string {
  if (!text) return '';
  return text.split('\n').map(line => {
    const words = line.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    if (words.length === 0) return line;

    let wordIndex = 0;
    const totalWords = words.length;

    return line.replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, (match) => {
      const lower = match.toLowerCase();
      const isFirst = (wordIndex === 0);
      const isLast = (wordIndex === totalWords - 1);
      wordIndex++;

      if (!isFirst && !isLast && SMALL_WORDS.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    });
  }).join('\n');
}

/**
 * 5. Capitalized Case / Start Case: Capitalizes the first letter of every single word.
 */
export function toCapitalizedCase(text: string): string {
  if (!text) return '';
  return text.replace(/[\p{L}\p{N}]+/gu, (match) => {
    return match.charAt(0).toUpperCase() + match.slice(1).toLowerCase();
  });
}

/**
 * 6. camelCase: Joins words with first word lowercased and subsequent words capitalized.
 */
export function toCamelCase(text: string): string {
  if (!text || !text.trim()) return '';
  const words = tokenizeWords(text);
  if (words.length === 0) return '';
  return words.map((w, index) => {
    const lower = w.toLowerCase();
    if (index === 0) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join('');
}

/**
 * 7. PascalCase: Joins words with all words capitalized.
 */
export function toPascalCase(text: string): string {
  if (!text || !text.trim()) return '';
  const words = tokenizeWords(text);
  return words.map((w) => {
    const lower = w.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join('');
}

/**
 * 8. snake_case: Joins lowercased words with underscores.
 */
export function toSnakeCase(text: string): string {
  if (!text || !text.trim()) return '';
  const words = tokenizeWords(text);
  return words.map(w => w.toLowerCase()).join('_');
}

/**
 * 9. SCREAMING_SNAKE_CASE: Joins uppercased words with underscores.
 */
export function toScreamingSnakeCase(text: string): string {
  if (!text || !text.trim()) return '';
  const words = tokenizeWords(text);
  return words.map(w => w.toUpperCase()).join('_');
}

/**
 * 10. kebab-case: Joins lowercased words with hyphens.
 */
export function toKebabCase(text: string): string {
  if (!text || !text.trim()) return '';
  const words = tokenizeWords(text);
  return words.map(w => w.toLowerCase()).join('-');
}

/**
 * 11. Alternating cAsE: Alternates letter case (aLtErNaTiNg).
 * Ignores spaces and symbols while maintaining state sequence.
 */
export function toAlternatingCase(text: string): string {
  if (!text) return '';
  let uppercaseNext = false;
  let result = '';
  for (const char of text) {
    const lower = char.toLowerCase();
    const upper = char.toUpperCase();
    if (lower !== upper) {
      result += uppercaseNext ? upper : lower;
      uppercaseNext = !uppercaseNext;
    } else {
      result += char;
    }
  }
  return result;
}

/**
 * 12. Inverse Case: Swaps case of every letter (upper -> lower, lower -> upper).
 */
export function toInverseCase(text: string): string {
  if (!text) return '';
  let result = '';
  for (const char of text) {
    const lower = char.toLowerCase();
    const upper = char.toUpperCase();
    if (char === upper && char !== lower) {
      result += lower;
    } else if (char === lower && char !== upper) {
      result += upper;
    } else {
      result += char;
    }
  }
  return result;
}

/**
 * Registry of all available case options with metadata & convert functions.
 */
export const CASE_CONVERTERS: Record<CaseType, CaseOption> = {
  uppercase: {
    id: 'uppercase',
    label: 'UPPERCASE',
    example: 'HELLO WORLD',
    description: 'Convert all letters to uppercase',
    convert: toUppercase,
  },
  lowercase: {
    id: 'lowercase',
    label: 'lowercase',
    example: 'hello world',
    description: 'Convert all letters to lowercase',
    convert: toLowercase,
  },
  sentence: {
    id: 'sentence',
    label: 'Sentence case',
    example: 'Hello world',
    description: 'Capitalize first letter of each sentence',
    convert: toSentenceCase,
  },
  title: {
    id: 'title',
    label: 'Title Case',
    example: 'Hello World of Code',
    description: 'Capitalize major words, lower minor words',
    convert: toTitleCase,
  },
  capitalized: {
    id: 'capitalized',
    label: 'Capitalized Case',
    example: 'Hello World Of Code',
    description: 'Capitalize every single word',
    convert: toCapitalizedCase,
  },
  camel: {
    id: 'camel',
    label: 'camelCase',
    example: 'helloWorld',
    description: 'Join words with initial lowercase',
    convert: toCamelCase,
  },
  pascal: {
    id: 'pascal',
    label: 'PascalCase',
    example: 'HelloWorld',
    description: 'Join words with initial capitals',
    convert: toPascalCase,
  },
  snake: {
    id: 'snake',
    label: 'snake_case',
    example: 'hello_world',
    description: 'Join lowercase words with underscores',
    convert: toSnakeCase,
  },
  screaming_snake: {
    id: 'screaming_snake',
    label: 'SCREAMING_SNAKE_CASE',
    example: 'HELLO_WORLD',
    description: 'Join uppercase words with underscores',
    convert: toScreamingSnakeCase,
  },
  kebab: {
    id: 'kebab',
    label: 'kebab-case',
    example: 'hello-world',
    description: 'Join lowercase words with hyphens',
    convert: toKebabCase,
  },
  alternating: {
    id: 'alternating',
    label: 'Alternating cAsE',
    example: 'hElLo WoRlD',
    description: 'Alternate letter case',
    convert: toAlternatingCase,
  },
  inverse: {
    id: 'inverse',
    label: 'Inverse Case',
    example: 'hELLO wORLD',
    description: 'Invert letter casing',
    convert: toInverseCase,
  },
};

/**
 * Helper to convert text using a case identifier string.
 */
export function convertTextCase(text: string, caseId: CaseType): string {
  const converter = CASE_CONVERTERS[caseId];
  if (!converter) return text;
  return converter.convert(text);
}
