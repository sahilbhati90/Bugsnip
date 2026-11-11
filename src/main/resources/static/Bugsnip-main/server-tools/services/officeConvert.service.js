import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { PDFDocument } from 'pdf-lib';
import { safeDeleteFile } from '../utils/tempCleanup.js';

const execFileAsync = promisify(execFile);

export class OfficeConversionError extends Error {
  constructor(message, code = 'OFFICE_CONVERSION_ERROR', statusCode = 500) {
    super(message);
    this.name = 'OfficeConversionError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

let cachedPythonExecutable = null;
let cachedOfficeExecutable = null;

/**
 * Detects the available Python executable on the system.
 * Tries 'python' first, then 'python3'.
 * @returns {Promise<string>} Path or command name of Python executable
 */
async function findPythonExecutable() {
  if (cachedPythonExecutable) {
    return cachedPythonExecutable;
  }

  const candidates = ['python', 'python3'];
  const testedCandidates = [];

  for (const cmd of candidates) {
    testedCandidates.push(cmd);
    try {
      const { stdout } = await execFileAsync(cmd, ['--version'], { windowsHide: true });
      cachedPythonExecutable = cmd;
      console.log(`[OfficeConvert] Python binary detected and active: ${cmd} (${(stdout || '').trim()})`);
      return cmd;
    } catch (err) {
      // Candidate not found or failed, try next
    }
  }

  throw new OfficeConversionError(
    `Python is not installed or not available on the system PATH. Tested candidate commands: ${testedCandidates.join(', ')}`,
    'PYTHON_NOT_INSTALLED',
    503
  );
}

/**
 * Detects the available LibreOffice (soffice) executable on the system.
 * @returns {Promise<string>} Path or name of LibreOffice executable
 */
async function findLibreOfficeExecutable() {
  if (cachedOfficeExecutable) {
    return cachedOfficeExecutable;
  }

  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  const candidates = isWin
    ? [
        'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
        'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
        'soffice.exe',
        'soffice',
      ]
    : isMac
    ? [
        '/Applications/LibreOffice.app/Contents/MacOS/soffice',
        'soffice',
        'libreoffice',
      ]
    : [
        '/usr/bin/soffice',
        '/usr/bin/libreoffice',
        'soffice',
        'libreoffice',
      ];

  const testedPaths = [];

  for (const cmd of candidates) {
    testedPaths.push(cmd);
    if (path.isAbsolute(cmd)) {
      try {
        await fs.access(cmd);
        cachedOfficeExecutable = cmd;
        console.log(`[OfficeConvert] LibreOffice binary detected and active: ${cmd}`);
        return cmd;
      } catch (err) {
        // Not found at absolute path
      }
    } else {
      try {
        await execFileAsync(isWin ? 'where.exe' : 'which', [cmd], { windowsHide: true });
        cachedOfficeExecutable = cmd;
        console.log(`[OfficeConvert] LibreOffice binary detected and active on PATH: ${cmd}`);
        return cmd;
      } catch (err) {
        // Not found on PATH
      }
    }
  }

  throw new OfficeConversionError(
    `LibreOffice is not installed or not available on system PATH. Tested candidate paths: ${testedPaths.join(', ')}`,
    'LIBREOFFICE_NOT_INSTALLED',
    503
  );
}

/**
 * Converts PDF to Word (.docx) using the Python pdf2docx library.
 * @param {Buffer} inputBuffer 
 * @returns {Promise<Buffer>} Converted DOCX Buffer
 */
async function convertPdfToWord(inputBuffer) {
  // Validate PDF integrity before invoking converter
  try {
    const pdfDoc = await PDFDocument.load(inputBuffer, { ignoreEncryption: true });
    if (pdfDoc.getPageCount() === 0) {
      throw new Error('PDF document contains 0 pages.');
    }
  } catch (pdfErr) {
    throw new OfficeConversionError('The uploaded PDF file is corrupted or unreadable.', 'INVALID_PDF', 400);
  }

  const pythonCmd = await findPythonExecutable();
  const scriptPath = path.resolve(process.cwd(), 'server-tools/scripts/pdf_to_docx.py');

  const tmpDir = path.resolve(process.cwd(), 'server-tools/tmp');
  await fs.mkdir(tmpDir, { recursive: true });

  const uniqueId = crypto.randomUUID();
  const inputPath = path.join(tmpDir, `input-${uniqueId}.pdf`);
  const outputPath = path.join(tmpDir, `output-${uniqueId}.docx`);

  try {
    await fs.writeFile(inputPath, inputBuffer);
    console.log(`[officeConvert.service] Wrote PDF temp file: ${inputPath}`);

    const args = [scriptPath, inputPath, outputPath];
    console.log(`[officeConvert.service] Executing python command: "${pythonCmd}" ${args.join(' ')}`);

    let result;
    try {
      result = await execFileAsync(pythonCmd, args, { timeout: 90000, windowsHide: true });
      if (result?.stdout) console.log(`[officeConvert.service python stdout]: ${result.stdout.trim()}`);
      if (result?.stderr) console.log(`[officeConvert.service python stderr]: ${result.stderr.trim()}`);
    } catch (execErr) {
      const stderrMsg = (execErr.stderr || '').toString().trim();
      const stdoutMsg = (execErr.stdout || '').toString().trim();
      const combinedDetails = `[stderr]: ${stderrMsg || '(none)'} | [stdout]: ${stdoutMsg || '(none)'} | [message]: ${execErr.message || ''}`;

      console.error(`[officeConvert.service ERROR] Python execFile failed:`, combinedDetails, execErr.stack);

      if (execErr.killed || execErr.signal === 'SIGTERM') {
        throw new OfficeConversionError('PDF to Word conversion timed out after 90 seconds.', 'TIMEOUT', 500);
      }

      if (
        stderrMsg.includes("No module named 'pdf2docx'") ||
        stderrMsg.includes('ImportError') ||
        (combinedDetails.includes('pdf2docx') && combinedDetails.includes('ModuleNotFoundError'))
      ) {
        throw new OfficeConversionError(
          'pdf2docx not installed — run: pip install pdf2docx',
          'PDF2DOCX_NOT_INSTALLED',
          503
        );
      }

      if (
        combinedDetails.toLowerCase().includes('password') ||
        combinedDetails.toLowerCase().includes('encrypted') ||
        combinedDetails.toLowerCase().includes('filedataerror') ||
        combinedDetails.toLowerCase().includes('formaterror')
      ) {
        throw new OfficeConversionError(
          'The input PDF file is invalid, encrypted, or corrupted.',
          'INVALID_PDF',
          400
        );
      }

      throw new OfficeConversionError(
        `PDF to Word conversion failed. ${combinedDetails}`,
        'EXECUTION_FAILED',
        500
      );
    }

    let convertedBuffer;
    try {
      convertedBuffer = await fs.readFile(outputPath);
      console.log(`[officeConvert.service] Read converted DOCX file: ${outputPath} (${convertedBuffer.length} bytes)`);
    } catch (err) {
      const stdoutMsg = (result?.stdout || '').toString().trim();
      const stderrMsg = (result?.stderr || '').toString().trim();
      console.error(`[officeConvert.service ERROR] DOCX output file not found: ${outputPath}`, err);
      throw new OfficeConversionError(
        `PDF to Word conversion completed without producing output file. [stdout]: ${stdoutMsg || '(none)'} | [stderr]: ${stderrMsg || '(none)'}`,
        'OUTPUT_NOT_FOUND',
        500
      );
    }

    if (!convertedBuffer || convertedBuffer.length === 0) {
      throw new OfficeConversionError('PDF to Word conversion produced an empty output file.', 'EMPTY_OUTPUT', 500);
    }

    return convertedBuffer;
  } catch (err) {
    if (err instanceof OfficeConversionError) {
      throw err;
    }

    console.error(`[officeConvert.service ERROR] Uncaught PDF to Word error:`, err);
    throw new OfficeConversionError(
      `PDF to Word conversion failed: ${err.message || 'Unknown error'}`,
      'EXECUTION_FAILED',
      500
    );
  } finally {
    // ALWAYS clean up temp input and output files
    await safeDeleteFile(inputPath);
    await safeDeleteFile(outputPath);
  }
}

/**
 * Converts Word (.docx / .doc) to PDF using LibreOffice headless mode.
 * @param {Buffer} inputBuffer 
 * @returns {Promise<Buffer>} Converted PDF Buffer
 */
async function convertWordToPdf(inputBuffer) {
  const sofficeCmd = await findLibreOfficeExecutable();

  const tmpDir = path.resolve(process.cwd(), 'server-tools/tmp');
  await fs.mkdir(tmpDir, { recursive: true });

  const uniqueId = crypto.randomUUID();
  const inputFileName = `input-${uniqueId}.docx`;
  const inputPath = path.join(tmpDir, inputFileName);
  const expectedOutputFileName = `input-${uniqueId}.pdf`;
  const outputPath = path.join(tmpDir, expectedOutputFileName);
  const profileDir = path.join(tmpDir, `profile-${uniqueId}`);

  try {
    await fs.mkdir(profileDir, { recursive: true });
    const profileUrl = encodeURI(`file:///${profileDir.replace(/\\/g, '/')}`);

    await fs.writeFile(inputPath, inputBuffer);
    console.log(`[officeConvert.service] Wrote Word temp file: ${inputPath}`);

    const isWin = process.platform === 'win32';

    const baseArgs = [
      ...(isWin ? [] : [`-env:UserInstallation=${profileUrl}`]),
      '--headless',
      '--norestore',
      '--invisible',
      '--convert-to',
      'pdf:writer_pdf_Export',
      '--outdir',
      tmpDir,
      inputPath,
    ];

    console.log(`[officeConvert.service] Executing command: "${sofficeCmd}" ${baseArgs.join(' ')}`);

    let result;
    try {
      result = await execFileAsync(sofficeCmd, baseArgs, { timeout: 90000, windowsHide: true });
      if (result?.stdout) console.log(`[officeConvert.service stdout]: ${result.stdout.trim()}`);
      if (result?.stderr) console.log(`[officeConvert.service stderr]: ${result.stderr.trim()}`);
    } catch (execErr) {
      const stderrMsg = (execErr.stderr || '').toString().trim();
      const stdoutMsg = (execErr.stdout || '').toString().trim();
      const combinedDetails = `[stderr]: ${stderrMsg || '(none)'} | [stdout]: ${stdoutMsg || '(none)'} | [message]: ${execErr.message || ''}`;

      console.error(`[officeConvert.service ERROR] execFile failed:`, combinedDetails, execErr.stack);

      if (execErr.killed || execErr.signal === 'SIGTERM') {
        throw new OfficeConversionError('Word to PDF conversion timed out after 90 seconds.', 'TIMEOUT', 500);
      }

      if (combinedDetails.toLowerCase().includes('password') || combinedDetails.toLowerCase().includes('protected')) {
        throw new OfficeConversionError('The input document is password-protected or encrypted and cannot be converted.', 'PASSWORD_PROTECTED', 400);
      }

      throw new OfficeConversionError(
        `Word to PDF conversion process failed. ${combinedDetails}`,
        'EXECUTION_FAILED',
        500
      );
    }

    let convertedBuffer;
    try {
      convertedBuffer = await fs.readFile(outputPath);
      console.log(`[officeConvert.service] Read converted PDF file: ${outputPath} (${convertedBuffer.length} bytes)`);
    } catch (err) {
      const stdoutMsg = (result?.stdout || '').toString().trim();
      const stderrMsg = (result?.stderr || '').toString().trim();
      console.error(`[officeConvert.service ERROR] Output file not found: ${outputPath}`, err);
      throw new OfficeConversionError(
        `Word to PDF conversion completed without producing output file ${expectedOutputFileName}. [stdout]: ${stdoutMsg || '(none)'} | [stderr]: ${stderrMsg || '(none)'}`,
        'OUTPUT_NOT_FOUND',
        500
      );
    }

    if (!convertedBuffer || convertedBuffer.length === 0) {
      throw new OfficeConversionError('Word to PDF conversion produced an empty output file.', 'EMPTY_OUTPUT', 500);
    }

    return convertedBuffer;
  } catch (err) {
    if (err instanceof OfficeConversionError) {
      throw err;
    }

    console.error(`[officeConvert.service ERROR] Uncaught Word to PDF error:`, err);
    throw new OfficeConversionError(
      `Word to PDF conversion failed: ${err.message || 'Unknown error'}`,
      'EXECUTION_FAILED',
      500
    );
  } finally {
    // ALWAYS clean up input, output, and isolated profile directory
    await safeDeleteFile(inputPath);
    await safeDeleteFile(outputPath);
    try {
      await fs.rm(profileDir, { recursive: true, force: true });
    } catch (profileErr) {
      // Ignore
    }
  }
}

/**
 * Converts documents between PDF and Word formats.
 * - 'pdf-to-word': Uses Python pdf2docx for editable paragraph document generation
 * - 'word-to-pdf': Uses LibreOffice headless export
 * @param {Buffer} inputBuffer 
 * @param {'pdf-to-word'|'word-to-pdf'} direction 
 * @returns {Promise<Buffer>} Converted document Buffer
 */
export async function convertDocument(inputBuffer, direction) {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new OfficeConversionError('Input file buffer is empty or invalid.', 'EMPTY_FILE', 400);
  }

  if (direction !== 'pdf-to-word' && direction !== 'word-to-pdf') {
    throw new OfficeConversionError('Invalid conversion direction. Must be "pdf-to-word" or "word-to-pdf".', 'INVALID_DIRECTION', 400);
  }

  console.log(`[officeConvert.service] Starting conversion direction: "${direction}", input size: ${inputBuffer.length} bytes`);

  if (direction === 'pdf-to-word') {
    return await convertPdfToWord(inputBuffer);
  } else {
    return await convertWordToPdf(inputBuffer);
  }
}
