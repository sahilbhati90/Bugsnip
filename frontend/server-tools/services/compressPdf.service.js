import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { PDFDocument } from 'pdf-lib';
import { safeDeleteFile } from '../utils/tempCleanup.js';

const execFileAsync = promisify(execFile);

export class PdfCompressionError extends Error {
  constructor(message, code = 'COMPRESSION_ERROR', statusCode = 500) {
    super(message);
    this.name = 'PdfCompressionError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const PDF_SETTINGS_MAP = {
  low: '/printer',     // Light compression, high quality (300 dpi)
  medium: '/ebook',    // Balanced compression & quality (150 dpi)
  high: '/screen',     // Maximum compression, lower quality (72 dpi)
};

let cachedGsExecutable = null;

/**
 * Detects the available Ghostscript executable on the system.
 * Tries candidate names first, then standard Windows installation locations as a fallback.
 * @returns {Promise<string>} Path or name of Ghostscript executable
 */
async function findGhostscriptExecutable() {
  if (cachedGsExecutable) {
    return cachedGsExecutable;
  }

  const isWin = process.platform === 'win32';
  const candidates = isWin
    ? ['gswin64c', 'gswin32c', 'gs']
    : ['gs', 'gswin64c'];

  // 1. Try PATH candidates with --version check
  for (const cmd of candidates) {
    try {
      const { stdout } = await execFileAsync(cmd, ['--version'], { windowsHide: true });
      const version = (stdout || '').trim();
      cachedGsExecutable = cmd;
      console.log(`[CompressPDF] Ghostscript binary detected and active: ${cmd} (version ${version})`);
      return cmd;
    } catch (err) {
      // Continue to next candidate
    }
  }

  // 2. Fallback for Windows if Node process inherited an old PATH
  if (isWin) {
    const gsBaseLocations = ['C:\\Program Files\\gs', 'C:\\Program Files (x86)\\gs'];
    for (const gsBase of gsBaseLocations) {
      try {
        const dirs = await fs.readdir(gsBase).catch(() => []);
        for (const dir of dirs.sort().reverse()) {
          const exeNames = ['gswin64c.exe', 'gswin32c.exe', 'gs.exe'];
          for (const exeName of exeNames) {
            const binPath = path.join(gsBase, dir, 'bin', exeName);
            try {
              const { stdout } = await execFileAsync(binPath, ['--version'], { windowsHide: true });
              const version = (stdout || '').trim();
              cachedGsExecutable = binPath;
              console.log(`[CompressPDF] Ghostscript binary detected and active: ${binPath} (version ${version})`);
              return binPath;
            } catch (err) {
              // Continue
            }
          }
        }
      } catch (err) {
        // Continue
      }
    }
  }

  throw new PdfCompressionError(
    'Ghostscript is not installed or not available on the system PATH. Please install Ghostscript (gswin64c / gs).',
    'GHOSTSCRIPT_NOT_INSTALLED',
    503
  );
}

/**
 * Compresses a PDF Buffer using Ghostscript.
 * @param {Buffer} inputBuffer 
 * @param {'low'|'medium'|'high'} [compressionLevel='medium'] 
 * @returns {Promise<Buffer>} Compressed PDF Buffer
 */
export async function compressPdf(inputBuffer, compressionLevel = 'medium') {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new PdfCompressionError('PDF input buffer is empty or invalid.', 'EMPTY_FILE', 400);
  }

  // Pre-validate PDF integrity to prevent Ghostscript hangs
  try {
    const pdfDoc = await PDFDocument.load(inputBuffer, { ignoreEncryption: true });
    if (pdfDoc.getPageCount() === 0) {
      throw new Error('PDF document contains 0 pages.');
    }
  } catch (pdfErr) {
    throw new PdfCompressionError('Failed to process PDF. The input file may be corrupted or invalid.', 'INVALID_PDF', 400);
  }

  const level = (compressionLevel || 'medium').toLowerCase();
  const pdfSetting = PDF_SETTINGS_MAP[level] || PDF_SETTINGS_MAP.medium;

  const gsCmd = await findGhostscriptExecutable();

  const tmpDir = path.resolve(process.cwd(), 'server-tools/tmp');
  await fs.mkdir(tmpDir, { recursive: true });

  const uniqueId = crypto.randomUUID();
  const inputPath = path.join(tmpDir, `input-${uniqueId}.pdf`);
  const outputPath = path.join(tmpDir, `output-${uniqueId}.pdf`);

  try {
    await fs.writeFile(inputPath, inputBuffer);

    const args = [
      '-sDEVICE=pdfwrite',
      '-dCompatibilityLevel=1.4',
      `-dPDFSETTINGS=${pdfSetting}`,
      '-dNOPAUSE',
      '-dQUIET',
      '-dBATCH',
      `-sOutputFile=${outputPath}`,
      inputPath
    ];

    await execFileAsync(gsCmd, args, { timeout: 60000, windowsHide: true });

    const compressedBuffer = await fs.readFile(outputPath);

    if (!compressedBuffer || compressedBuffer.length === 0) {
      throw new PdfCompressionError('Ghostscript produced an empty output file.', 'EMPTY_OUTPUT', 500);
    }

    return compressedBuffer;
  } catch (err) {
    if (err instanceof PdfCompressionError) {
      throw err;
    }

    if (err.killed || err.signal === 'SIGTERM') {
      throw new PdfCompressionError('Ghostscript PDF compression timed out after 60 seconds.', 'TIMEOUT', 500);
    }

    const stderrMsg = err.stderr || err.message || '';
    if (stderrMsg.toLowerCase().includes('pdf') || stderrMsg.toLowerCase().includes('syntaxerror')) {
      throw new PdfCompressionError('Failed to process PDF. The input file may be corrupted or invalid.', 'INVALID_PDF', 400);
    }

    throw new PdfCompressionError(
      `Ghostscript PDF compression failed: ${stderrMsg.trim() || 'Unknown process error'}`,
      'EXECUTION_FAILED',
      500
    );
  } finally {
    // ALWAYS clean up temp input and output files
    await safeDeleteFile(inputPath);
    await safeDeleteFile(outputPath);
  }
}
