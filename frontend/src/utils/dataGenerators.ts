/**
 * Data Generators & Formatting Utility Functions
 * 
 * Provides pure functions for generating synthetic Lorem Ipsum text and fake structured dummy data.
 * All generation functions support an optional PRNG seed for reproducible output.
 * CSV generation handles strict escaping for quotes and commas.
 * JSON generation produces valid, parseable JSON arrays.
 */

import {
  LOREM_WORDS,
  FIRST_NAMES,
  LAST_NAMES,
  EMAIL_DOMAINS,
  STREET_NAMES,
  STREET_TYPES,
  CITIES,
  STATES,
  COMPANY_PREFIXES,
  COMPANY_SUFFIXES,
  JOB_TITLES
} from './dummyDataBanks';

/**
 * Creates a pseudo-random number generator (PRNG) function.
 * Uses the Mulberry32 algorithm if a numeric seed is provided, otherwise falls back to Math.random.
 */
export function createPRNG(seed?: number): () => number {
  if (seed === undefined || isNaN(seed)) {
    return Math.random;
  }
  let s = Math.floor(Math.abs(seed)) >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helper to pick a random item from an array using a PRNG function */
export function getRandomElement<T>(arr: T[], rand: () => number): T {
  const index = Math.floor(rand() * arr.length);
  return arr[Math.min(index, arr.length - 1)];
}

/** Helper to pick a random integer in inclusive range [min, max] using a PRNG function */
export function getRandomInt(min: number, max: number, rand: () => number): number {
  const lower = Math.ceil(Math.min(min, max));
  const upper = Math.floor(Math.max(min, max));
  return Math.floor(rand() * (upper - lower + 1)) + lower;
}

/* ==========================================================================
   LOREM IPSUM GENERATORS
   ========================================================================== */

const CLASSIC_OPENING = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit';

/**
 * Generates a string of random Lorem Ipsum words.
 */
export function generateLoremWords(
  count: number,
  startWithClassic: boolean,
  rand: () => number = Math.random
): string {
  if (count <= 0) return '';
  
  const words: string[] = [];
  
  if (startWithClassic) {
    const classicWords = CLASSIC_OPENING.toLowerCase().replace(/,/g, '').split(' ');
    for (let i = 0; i < Math.min(count, classicWords.length); i++) {
      words.push(classicWords[i]);
    }
  }
  
  while (words.length < count) {
    words.push(getRandomElement(LOREM_WORDS, rand));
  }
  
  // Capitalize first word
  if (words.length > 0) {
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  }
  
  return words.join(' ');
}

/**
 * Generates a random sentence (5-14 words long).
 */
export function generateLoremSentence(rand: () => number = Math.random): string {
  const wordCount = getRandomInt(5, 14, rand);
  const sentenceWords: string[] = [];
  
  for (let i = 0; i < wordCount; i++) {
    sentenceWords.push(getRandomElement(LOREM_WORDS, rand));
  }
  
  // Capitalize first letter
  let sentence = sentenceWords.join(' ');
  sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  
  // Optionally add a comma in longer sentences
  if (wordCount > 8 && rand() > 0.5) {
    const commaIndex = Math.floor(wordCount / 2);
    const parts = sentence.split(' ');
    parts[commaIndex] = parts[commaIndex] + ',';
    sentence = parts.join(' ');
  }
  
  return sentence + '.';
}

/**
 * Generates a given number of Lorem Ipsum sentences.
 */
export function generateLoremSentences(
  count: number,
  startWithClassic: boolean,
  rand: () => number = Math.random
): string {
  if (count <= 0) return '';
  
  const sentences: string[] = [];
  
  if (startWithClassic) {
    sentences.push(CLASSIC_OPENING + '.');
  }
  
  while (sentences.length < count) {
    sentences.push(generateLoremSentence(rand));
  }
  
  return sentences.join(' ');
}

/**
 * Generates a single paragraph consisting of 3-7 sentences.
 */
export function generateLoremParagraph(rand: () => number = Math.random): string {
  const sentenceCount = getRandomInt(3, 7, rand);
  const sentences: string[] = [];
  for (let i = 0; i < sentenceCount; i++) {
    sentences.push(generateLoremSentence(rand));
  }
  return sentences.join(' ');
}

/**
 * Generates multiple paragraphs of Lorem Ipsum text, optionally wrapped in <p> tags.
 */
export function generateLoremParagraphs(
  count: number,
  startWithClassic: boolean,
  includeHtmlTags: boolean,
  rand: () => number = Math.random
): string {
  if (count <= 0) return '';
  
  const paragraphs: string[] = [];
  
  for (let i = 0; i < count; i++) {
    let paragraphText = '';
    if (i === 0 && startWithClassic) {
      const restSentences = getRandomInt(2, 5, rand);
      const extraSentences: string[] = [];
      for (let s = 0; s < restSentences; s++) {
        extraSentences.push(generateLoremSentence(rand));
      }
      paragraphText = `${CLASSIC_OPENING}. ${extraSentences.join(' ')}`;
    } else {
      paragraphText = generateLoremParagraph(rand);
    }
    
    if (includeHtmlTags) {
      paragraphs.push(`<p>${paragraphText}</p>`);
    } else {
      paragraphs.push(paragraphText);
    }
  }
  
  return paragraphs.join(includeHtmlTags ? '\n\n' : '\n\n');
}

/* ==========================================================================
   SYNTHETIC DUMMY DATA FIELD GENERATORS
   ========================================================================== */

export function generateFakeFirstName(rand: () => number = Math.random): string {
  return getRandomElement(FIRST_NAMES, rand);
}

export function generateFakeLastName(rand: () => number = Math.random): string {
  return getRandomElement(LAST_NAMES, rand);
}

export function generateFakeFullName(rand: () => number = Math.random): string {
  return `${generateFakeFirstName(rand)} ${generateFakeLastName(rand)}`;
}

export function generateFakeEmail(fullName?: string, rand: () => number = Math.random): string {
  const name = fullName || generateFakeFullName(rand);
  const parts = name.toLowerCase().replace(/[^a-z ]/g, '').split(' ');
  const first = parts[0] || 'user';
  const last = parts[1] || 'test';
  const num = getRandomInt(10, 999, rand);
  const domain = getRandomElement(EMAIL_DOMAINS, rand);
  return `${first}.${last}${num}@${domain}`;
}

export function generateFakePhone(rand: () => number = Math.random): string {
  // Safe synthetic phone pattern using reserved 555 exchange prefix
  const areaCode = getRandomInt(201, 989, rand);
  const lineNum = String(getRandomInt(1000, 9999, rand)).padStart(4, '0');
  const subscriber = String(getRandomInt(100, 999, rand)).padStart(3, '0');
  return `(${areaCode}) 555-${subscriber}${lineNum.slice(-1)}`;
}

export function generateFakeAddress(rand: () => number = Math.random): string {
  const streetNum = getRandomInt(100, 9999, rand);
  const streetName = getRandomElement(STREET_NAMES, rand);
  const streetType = getRandomElement(STREET_TYPES, rand);
  const city = getRandomElement(CITIES, rand);
  const state = getRandomElement(STATES, rand);
  const zip = String(getRandomInt(10000, 99950, rand)).padStart(5, '0');
  return `${streetNum} ${streetName} ${streetType}, ${city}, ${state} ${zip}`;
}

export function generateFakeCompany(rand: () => number = Math.random): string {
  const prefix = getRandomElement(COMPANY_PREFIXES, rand);
  const suffix = getRandomElement(COMPANY_SUFFIXES, rand);
  return `${prefix} ${suffix}`;
}

export function generateFakeJobTitle(rand: () => number = Math.random): string {
  return getRandomElement(JOB_TITLES, rand);
}

export function generateFakeDate(
  startDateStr: string = '2020-01-01',
  endDateStr: string = '2026-12-31',
  format: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD' = 'YYYY-MM-DD',
  rand: () => number = Math.random
): string {
  let startTimestamp = Date.parse(startDateStr);
  let endTimestamp = Date.parse(endDateStr);
  
  if (isNaN(startTimestamp)) startTimestamp = new Date(2020, 0, 1).getTime();
  if (isNaN(endTimestamp)) endTimestamp = new Date(2026, 11, 31).getTime();
  
  if (startTimestamp > endTimestamp) {
    const temp = startTimestamp;
    startTimestamp = endTimestamp;
    endTimestamp = temp;
  }
  
  const randomTimestamp = startTimestamp + Math.floor(rand() * (endTimestamp - startTimestamp));
  const d = new Date(randomTimestamp);
  
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  
  if (format === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  return `${year}-${month}-${day}`;
}

export function generateUUIDv4(rand: () => number = Math.random): string {
  // Use crypto.randomUUID if available and using native Math.random
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' && rand === Math.random) {
    try {
      return crypto.randomUUID();
    } catch {
      // Fallback if crypto throws
    }
  }
  
  // Fallback RFC4122 v4 generator using custom or default PRNG
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(rand() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateRandomNumber(min: number, max: number, rand: () => number = Math.random): number {
  return getRandomInt(min, max, rand);
}

export function generateRandomBoolean(rand: () => number = Math.random): boolean {
  return rand() >= 0.5;
}

/* ==========================================================================
   COMBINED DUMMY DATA GENERATION & EXPORT FORMATTING
   ========================================================================== */

export interface DummyFieldsSelected {
  name?: boolean;
  email?: boolean;
  phone?: boolean;
  address?: boolean;
  company?: boolean;
  jobTitle?: boolean;
  date?: boolean;
  uuid?: boolean;
  randomNumber?: boolean;
  booleanValue?: boolean;
}

export interface DummyGeneratorOptions {
  fields: DummyFieldsSelected;
  rowCount: number;
  outputFormat: 'plain' | 'csv' | 'json';
  dateFormat?: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  dateStart?: string;
  dateEnd?: string;
  numberMin?: number;
  numberMax?: number;
  seed?: number;
}

/**
 * Generates synthetic combined dummy data based on user configuration.
 */
export function generateDummyData(options: DummyGeneratorOptions): string {
  const {
    fields,
    rowCount,
    outputFormat,
    dateFormat = 'YYYY-MM-DD',
    dateStart = '2020-01-01',
    dateEnd = '2026-12-31',
    numberMin = 1,
    numberMax = 100,
    seed
  } = options;

  // Validate count limit to avoid browser lockup
  const safeCount = Math.min(Math.max(1, Math.floor(rowCount || 1)), 1000);
  const rand = createPRNG(seed);

  // Determine active fields
  const activeFields: { key: string; gen: () => any }[] = [];

  if (fields.name) activeFields.push({ key: 'Full Name', gen: () => generateFakeFullName(rand) });
  if (fields.email) activeFields.push({ key: 'Email', gen: () => generateFakeEmail(undefined, rand) });
  if (fields.phone) activeFields.push({ key: 'Phone', gen: () => generateFakePhone(rand) });
  if (fields.address) activeFields.push({ key: 'Address', gen: () => generateFakeAddress(rand) });
  if (fields.company) activeFields.push({ key: 'Company', gen: () => generateFakeCompany(rand) });
  if (fields.jobTitle) activeFields.push({ key: 'Job Title', gen: () => generateFakeJobTitle(rand) });
  if (fields.date) activeFields.push({ key: 'Date', gen: () => generateFakeDate(dateStart, dateEnd, dateFormat, rand) });
  if (fields.uuid) activeFields.push({ key: 'UUID', gen: () => generateUUIDv4(rand) });
  if (fields.randomNumber) activeFields.push({ key: 'Random Number', gen: () => generateRandomNumber(numberMin, numberMax, rand) });
  if (fields.booleanValue) activeFields.push({ key: 'Boolean', gen: () => generateRandomBoolean(rand) });

  // Default fallback if no fields selected
  if (activeFields.length === 0) {
    activeFields.push({ key: 'Full Name', gen: () => generateFakeFullName(rand) });
  }

  // Generate row records
  const records: Record<string, any>[] = [];
  for (let i = 0; i < safeCount; i++) {
    const row: Record<string, any> = {};
    for (const field of activeFields) {
      row[field.key] = field.gen();
    }
    records.push(row);
  }

  // Format 1: Plain list (if single field or explicit plain format)
  if (outputFormat === 'plain') {
    if (activeFields.length === 1) {
      const singleKey = activeFields[0].key;
      return records.map((r) => String(r[singleKey])).join('\n');
    } else {
      // Formatted key-value text lines
      return records
        .map((r, idx) => `Item #${idx + 1}:\n` + Object.entries(r).map(([k, v]) => `  ${k}: ${v}`).join('\n'))
        .join('\n\n');
    }
  }

  // Format 2: JSON format (guaranteed valid JSON array)
  if (outputFormat === 'json') {
    if (activeFields.length === 1) {
      const singleKey = activeFields[0].key;
      const singleValues = records.map((r) => r[singleKey]);
      return JSON.stringify(singleValues, null, 2);
    }
    return JSON.stringify(records, null, 2);
  }

  // Format 3: CSV format (properly quoted & escaped for commas, quotes, and newlines)
  if (outputFormat === 'csv') {
    const headers = activeFields.map((f) => f.key);
    
    const escapeCsvCell = (val: any): string => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headerLine = headers.map(escapeCsvCell).join(',');
    const dataLines = records.map((row) =>
      headers.map((h) => escapeCsvCell(row[h])).join(',')
    );

    return [headerLine, ...dataLines].join('\n');
  }

  return '';
}
