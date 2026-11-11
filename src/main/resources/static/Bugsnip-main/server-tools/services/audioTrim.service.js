import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { safeDeleteFile } from '../utils/tempCleanup.js';
import { 
  findFfmpegExecutable, 
  findFfprobeExecutable, 
  getMediaMetadata as getSharedMediaMetadata, 
  getMediaDuration as getSharedMediaDuration 
} from '../utils/ffmpegDetection.js';

const execFileAsync = promisify(execFile);

export class AudioTrimError extends Error {
  constructor(message, code = 'AUDIO_TRIM_ERROR', statusCode = 500) {
    super(message);
    this.name = 'AudioTrimError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

// Re-export binary finders for backwards compatibility
export { findFfmpegExecutable, findFfprobeExecutable };

/**
 * Extracts the duration (in seconds) and format of an audio buffer using ffprobe.
 * @param {Buffer} inputBuffer 
 * @returns {Promise<{ duration: number, formatName: string }>}
 */
export async function getAudioMetadata(inputBuffer) {
  try {
    return await getSharedMediaMetadata(inputBuffer, 'audio');
  } catch (err) {
    if (err instanceof AudioTrimError) throw err;
    throw new AudioTrimError(err.message || 'Failed to inspect audio file.', err.code || 'INVALID_AUDIO', err.statusCode || 400);
  }
}

/**
 * Returns audio duration in seconds using ffprobe.
 * @param {Buffer} inputBuffer 
 * @returns {Promise<number>} Duration in seconds
 */
export async function getAudioDuration(inputBuffer) {
  const { duration } = await getAudioMetadata(inputBuffer);
  return duration;
}

/**
 * Trims an audio file buffer to the specified start and end timestamps.
 * @param {Buffer} inputBuffer Audio file buffer
 * @param {number} startTime Start time in seconds
 * @param {number} endTime End time in seconds
 * @param {'mp3'|'wav'|'aac'} [targetFormat='mp3'] Target output format
 * @returns {Promise<Buffer>} Trimmed audio buffer
 */
export async function trimAudio(inputBuffer, startTime, endTime, targetFormat = 'mp3') {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new AudioTrimError('Input audio buffer is empty or invalid.', 'EMPTY_FILE', 400);
  }

  const start = parseFloat(startTime);
  const end = parseFloat(endTime);

  if (isNaN(start) || isNaN(end)) {
    throw new AudioTrimError('Start time and end time must be valid numbers in seconds.', 'INVALID_TIME_RANGE', 400);
  }

  if (start < 0) {
    throw new AudioTrimError('Start time cannot be negative.', 'INVALID_TIME_RANGE', 400);
  }

  if (start >= end) {
    throw new AudioTrimError('Start time must be strictly less than end time.', 'INVALID_TIME_RANGE', 400);
  }

  // Inspect audio metadata and total duration first
  const { duration: totalDuration, formatName } = await getAudioMetadata(inputBuffer);

  if (start >= totalDuration) {
    throw new AudioTrimError(`Start time (${start.toFixed(2)}s) cannot exceed total audio duration (${totalDuration.toFixed(2)}s).`, 'INVALID_TIME_RANGE', 400);
  }

  // Cap end time gracefully to duration if within 1 second tolerance, otherwise error
  const safeEndTime = Math.min(end, totalDuration);
  if (safeEndTime <= start) {
    throw new AudioTrimError('Selected trim duration is too short or exceeds audio boundaries.', 'INVALID_TIME_RANGE', 400);
  }

  const validFormats = ['mp3', 'wav', 'aac'];
  const normalizedFormat = (targetFormat || 'mp3').toLowerCase();
  const format = validFormats.includes(normalizedFormat) ? normalizedFormat : 'mp3';

  const ffmpegCmd = await findFfmpegExecutable();
  const tmpDir = path.resolve(process.cwd(), 'server-tools/tmp');
  await fs.mkdir(tmpDir, { recursive: true });

  const uniqueId = crypto.randomUUID();
  const inputExt = formatName.includes('mp3') ? 'mp3' : formatName.includes('wav') ? 'wav' : formatName.includes('aac') || formatName.includes('mp4') ? 'aac' : 'audio';
  const inputPath = path.join(tmpDir, `input-${uniqueId}.${inputExt}`);
  const outputPath = path.join(tmpDir, `trimmed-${uniqueId}.${format}`);

  try {
    await fs.writeFile(inputPath, inputBuffer);
    console.log(`[audioTrim.service] Wrote audio temp input: ${inputPath} (${inputBuffer.length} bytes)`);

    // Determine encoding strategy: stream copy when input and output match, otherwise re-encode
    const isSameFormat = (inputExt === format);
    let codecArgs = [];

    if (isSameFormat && format === 'mp3') {
      codecArgs = ['-c', 'copy'];
    } else if (isSameFormat && format === 'wav') {
      codecArgs = ['-c', 'copy'];
    } else if (isSameFormat && format === 'aac') {
      codecArgs = ['-c', 'copy'];
    } else {
      // High-fidelity re-encoding
      if (format === 'mp3') {
        codecArgs = ['-c:a', 'libmp3lame', '-q:a', '2'];
      } else if (format === 'wav') {
        codecArgs = ['-c:a', 'pcm_s16le'];
      } else if (format === 'aac') {
        codecArgs = ['-c:a', 'aac', '-b:a', '192k'];
      }
    }

    const args = [
      '-y',
      '-ss', start.toString(),
      '-to', safeEndTime.toString(),
      '-i', inputPath,
      ...codecArgs,
      outputPath
    ];

    console.log(`[audioTrim.service] Executing ffmpeg: "${ffmpegCmd}" ${args.join(' ')}`);

    let result;
    try {
      result = await execFileAsync(ffmpegCmd, args, { timeout: 60000, windowsHide: true });
      if (result?.stderr) console.log(`[audioTrim.service ffmpeg stderr]:\n${result.stderr.trim()}`);
    } catch (execErr) {
      // Fallback: If copy failed due to keyframe boundaries, retry with re-encode
      if (codecArgs.includes('copy')) {
        console.warn('[audioTrim.service] Stream copy failed, retrying with re-encode...');
        const fallbackCodecArgs = format === 'wav' 
          ? ['-c:a', 'pcm_s16le'] 
          : format === 'aac' 
          ? ['-c:a', 'aac', '-b:a', '192k'] 
          : ['-c:a', 'libmp3lame', '-q:a', '2'];

        const fallbackArgs = [
          '-y',
          '-ss', start.toString(),
          '-to', safeEndTime.toString(),
          '-i', inputPath,
          ...fallbackCodecArgs,
          outputPath
        ];
        result = await execFileAsync(ffmpegCmd, fallbackArgs, { timeout: 60000, windowsHide: true });
      } else {
        throw execErr;
      }
    }

    let trimmedBuffer;
    try {
      trimmedBuffer = await fs.readFile(outputPath);
      console.log(`[audioTrim.service] Read trimmed output file: ${outputPath} (${trimmedBuffer.length} bytes)`);
    } catch (readErr) {
      throw new AudioTrimError('FFmpeg completed without creating output file.', 'OUTPUT_NOT_FOUND', 500);
    }

    if (!trimmedBuffer || trimmedBuffer.length === 0) {
      throw new AudioTrimError('FFmpeg produced an empty audio output file.', 'EMPTY_OUTPUT', 500);
    }

    return trimmedBuffer;
  } catch (err) {
    if (err instanceof AudioTrimError) {
      throw err;
    }

    if (err.killed || err.signal === 'SIGTERM') {
      throw new AudioTrimError('Audio trimming process timed out after 60 seconds.', 'TIMEOUT', 500);
    }

    const stderrMsg = (err.stderr || err.message || '').toString().trim();
    console.error(`[audioTrim.service ERROR] ffmpeg trimming failed:`, stderrMsg, err.stack);

    throw new AudioTrimError(
      `Audio trimming failed: ${stderrMsg || 'Unknown process error'}`,
      'EXECUTION_FAILED',
      500
    );
  } finally {
    await safeDeleteFile(inputPath);
    await safeDeleteFile(outputPath);
  }
}
