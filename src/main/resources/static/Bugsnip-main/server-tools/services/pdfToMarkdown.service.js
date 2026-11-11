import { extractText } from 'unpdf';

export class PdfProcessingError extends Error {
  constructor(message, code = 'PROCESSING_ERROR', statusCode = 400) {
    super(message);
    this.name = 'PdfProcessingError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Converts a PDF Buffer into structured Markdown text using native ESM unpdf.
 * @param {Buffer} buffer 
 * @returns {Promise<string>} Markdown text
 */
export async function convertPdfToMarkdown(buffer) {
  if (!buffer || buffer.length === 0) {
    throw new PdfProcessingError('PDF buffer is empty or invalid.', 'EMPTY_FILE', 400);
  }

  let rawText = '';
  try {
    const uint8Array = new Uint8Array(buffer);
    const { text } = await extractText(uint8Array, { mergePages: true });
    rawText = Array.isArray(text) ? text.join('\n\n') : (text || '');
  } catch (err) {
    const errorMsg = (err?.message || '').toLowerCase();
    if (errorMsg.includes('encrypted') || errorMsg.includes('password')) {
      throw new PdfProcessingError('The PDF file is encrypted or password-protected and cannot be processed.', 'ENCRYPTED_PDF', 400);
    }
    throw new PdfProcessingError('Failed to parse PDF file. The file may be corrupted or not a valid PDF.', 'CORRUPTED_PDF', 400);
  }

  if (!rawText || rawText.trim().length === 0) {
    throw new PdfProcessingError('The PDF file contains no readable text content.', 'EMPTY_CONTENT', 400);
  }

  const markdown = formatTextToMarkdown(rawText);

  if (!markdown || markdown.trim().length === 0) {
    throw new PdfProcessingError('Failed to generate markdown from PDF text content.', 'EMPTY_MARKDOWN', 500);
  }

  return markdown;
}

/**
 * Heuristic parser to convert raw PDF text into clean Markdown
 */
function formatTextToMarkdown(rawText) {
  // Normalize line endings
  const lines = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  const processedLines = [];
  let currentParagraph = [];

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      const paragraphText = currentParagraph.join(' ').replace(/\s+/g, ' ').trim();
      if (paragraphText) {
        processedLines.push(paragraphText);
      }
      currentParagraph = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Blank line indicates paragraph boundary
    if (!line) {
      flushParagraph();
      continue;
    }

    // Check for bullet list item: leading -, *, •, ‣, ⁃
    const bulletMatch = line.match(/^([•\-\*⁃‣])\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      processedLines.push(`- ${bulletMatch[2].trim()}`);
      continue;
    }

    // Check for numbered list item: e.g. "1.", "1)", "1. "
    const numberedMatch = line.match(/^(\d+)[\.\)]\s+(.+)$/);
    if (numberedMatch) {
      flushParagraph();
      processedLines.push(`${numberedMatch[1]}. ${numberedMatch[2].trim()}`);
      continue;
    }

    // Heading heuristics:
    // Standalone short line (<= 60 chars) without ending punctuation (. , ; :)
    const isHeadingCandidate = 
      line.length <= 60 && 
      !/[.,;:!?]$/.test(line) &&
      !line.startsWith('-') && 
      !line.startsWith('*');

    if (isHeadingCandidate) {
      const isAllCaps = line.length >= 3 && line === line.toUpperCase() && /[A-Z]/.test(line);
      const words = line.split(' ');
      const isTitleCase = line.length <= 45 && words.length <= 8 && words.every(w => {
        if (!w) return true;
        const lower = w.toLowerCase();
        const minorWords = ['and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'a', 'an', 'the', 'by', 'from'];
        if (minorWords.includes(lower)) return true;
        return /^[A-Z0-9#\-_]/.test(w);
      });

      if (isAllCaps) {
        flushParagraph();
        processedLines.push(`## ${line}`);
        continue;
      } else if (isTitleCase) {
        flushParagraph();
        processedLines.push(`### ${line}`);
        continue;
      }
    }

    // Otherwise accumulate as part of paragraph
    currentParagraph.push(line);
  }

  flushParagraph();

  return processedLines
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
