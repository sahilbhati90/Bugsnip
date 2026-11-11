import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { safeDeleteFile } from '../utils/tempCleanup.js';
import { 
  findFfmpegExecutable, 
  getMediaMetadata, 
  getMediaDuration as getSharedMediaDuration 
} from '../utils/ffmpegDetection.js';

const execFileAsync = promisify(execFile);

export class VideoToGifError extends Error {
  constructor(message, code = 'VIDEO_TO_GIF_ERROR', statusCode = 500) {
    super(message);
    this.name = 'VideoToGifError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export const MAX_GIF_DURATION_SECONDS = 20;

/**
 * Returns video duration in seconds using ffprobe.
 * @param {Buffer} inputBuffer 
 * @returns {Promise<number>} Duration in seconds
 */
export async function getVideoDuration(inputBuffer) {
  try {
    const { duration } = await getMediaMetadata(inputBuffer, 'video');
    return duration;
  } catch (err) {
    if (err instanceof VideoToGifError) throw err;
    throw new VideoToGifError(err.message || 'Failed to inspect video duration.', err.code || 'INVALID_VIDEO', err.statusCode || 400);
  }
}

/**
 * Converts a video clip to an animated GIF using a two-step palettegen + paletteuse FFmpeg pipeline.
 * @param {Buffer} inputBuffer Video file buffer
 * @param {Object} [options]
 * @param {number} options.startTime Start timestamp in seconds
 * @param {number} options.endTime End timestamp in seconds
 * @param {number} [options.fps=12] Frame rate (clamped between 1 and 20)
 * @param {number} [options.width=480] Max width in pixels (clamped between 120 and 720)
 * @returns {Promise<Buffer>} Generated GIF buffer
 */
export async function convertVideoToGif(inputBuffer, options = {}) {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new VideoToGifError('Input video buffer is empty or invalid.', 'EMPTY_FILE', 400);
  }

  const startTime = parseFloat(options.startTime);
  const endTime = parseFloat(options.endTime);

  if (isNaN(startTime) || isNaN(endTime)) {
    throw new VideoToGifError('Start time and end time must be valid numbers in seconds.', 'INVALID_TIME_RANGE', 400);
  }

  if (startTime < 0) {
    throw new VideoToGifError('Start time cannot be negative.', 'INVALID_TIME_RANGE', 400);
  }

  if (startTime >= endTime) {
    throw new VideoToGifError('Start time must be strictly less than end time.', 'INVALID_TIME_RANGE', 400);
  }

  // 1. Inspect total video duration with ffprobe
  const { duration: totalDuration, formatName } = await getMediaMetadata(inputBuffer, 'video');

  if (startTime >= totalDuration) {
    throw new VideoToGifError(
      `Start timestamp (${startTime.toFixed(1)}s) cannot exceed total video duration (${totalDuration.toFixed(1)}s).`,
      'INVALID_TIME_RANGE',
      400
    );
  }

  const safeEndTime = Math.min(endTime, totalDuration);
  const clipDuration = safeEndTime - startTime;

  if (clipDuration <= 0.1) {
    throw new VideoToGifError('Selected clip range is too short (minimum 0.1 seconds required).', 'INVALID_TIME_RANGE', 400);
  }

  // 2. Enforce maximum 20-second clip duration limit
  if (clipDuration > (MAX_GIF_DURATION_SECONDS + 0.05)) {
    throw new VideoToGifError(
      `Selected clip duration (${clipDuration.toFixed(1)}s) exceeds the maximum limit of ${MAX_GIF_DURATION_SECONDS} seconds for GIF generation. Please select a shorter range.`,
      'CLIP_TOO_LONG',
      400
    );
  }

  // 3. Normalize & clamp FPS (default 12, max 20, min 1) and Width (default 480, max 720, min 120)
  const rawFps = parseInt(options.fps, 10);
  const fps = isNaN(rawFps) ? 12 : Math.max(1, Math.min(20, rawFps));

  const rawWidth = parseInt(options.width, 10);
  const width = isNaN(rawWidth) ? 480 : Math.max(120, Math.min(720, rawWidth));

  const ffmpegCmd = await findFfmpegExecutable();
  const tmpDir = path.resolve(process.cwd(), 'server-tools/tmp');
  await fs.mkdir(tmpDir, { recursive: true });

  const uniqueId = crypto.randomUUID();
  const inputExt = formatName.includes('webm') ? 'webm' : 'mp4';
  const inputPath = path.join(tmpDir, `input-${uniqueId}.${inputExt}`);
  const palettePath = path.join(tmpDir, `palette-${uniqueId}.png`);
  const outputPath = path.join(tmpDir, `output-${uniqueId}.gif`);

  try {
    await fs.writeFile(inputPath, inputBuffer);
    console.log(`[videoToGif.service] Wrote temp video: ${inputPath} (${inputBuffer.length} bytes), target: ${width}px @ ${fps}fps, range: ${startTime.toFixed(2)}s - ${safeEndTime.toFixed(2)}s`);

    // --- STEP 1: Generate Optimal 256-color Palette ---
    const step1Args = [
      '-y',
      '-ss', startTime.toString(),
      '-to', safeEndTime.toString(),
      '-i', inputPath,
      '-vf', `fps=${fps},scale=${width}:-1:flags=lanczos,palettegen`,
      palettePath
    ];

    console.log(`[videoToGif.service] Executing Step 1 (Palettegen): "${ffmpegCmd}" ${step1Args.join(' ')}`);
    try {
      await execFileAsync(ffmpegCmd, step1Args, { timeout: 60000, windowsHide: true });
    } catch (step1Err) {
      const stderr = (step1Err.stderr || step1Err.message || '').toString().trim();
      console.error('[videoToGif.service ERROR] Step 1 (Palettegen) failed:', stderr);
      if (step1Err.killed || step1Err.signal === 'SIGTERM') {
        throw new VideoToGifError('Video palette generation timed out after 60 seconds.', 'TIMEOUT', 500);
      }
      throw new VideoToGifError(`GIF palette generation failed (Step 1): ${stderr || 'Unknown error'}`, 'EXECUTION_FAILED', 500);
    }

    // --- STEP 2: Render High-Quality GIF Using Palette ---
    const step2Args = [
      '-y',
      '-ss', startTime.toString(),
      '-to', safeEndTime.toString(),
      '-i', inputPath,
      '-i', palettePath,
      '-filter_complex', `fps=${fps},scale=${width}:-1:flags=lanczos[x];[x][1:v]paletteuse`,
      outputPath
    ];

    console.log(`[videoToGif.service] Executing Step 2 (Paletteuse): "${ffmpegCmd}" ${step2Args.join(' ')}`);
    try {
      await execFileAsync(ffmpegCmd, step2Args, { timeout: 60000, windowsHide: true });
    } catch (step2Err) {
      const stderr = (step2Err.stderr || step2Err.message || '').toString().trim();
      console.error('[videoToGif.service ERROR] Step 2 (Paletteuse) failed:', stderr);
      if (step2Err.killed || step2Err.signal === 'SIGTERM') {
        throw new VideoToGifError('GIF rendering timed out after 60 seconds.', 'TIMEOUT', 500);
      }
      throw new VideoToGifError(`GIF rendering failed (Step 2): ${stderr || 'Unknown error'}`, 'EXECUTION_FAILED', 500);
    }

    // 4. Read final GIF buffer
    let gifBuffer;
    try {
      gifBuffer = await fs.readFile(outputPath);
      console.log(`[videoToGif.service] Read converted GIF output: ${outputPath} (${gifBuffer.length} bytes)`);
    } catch (readErr) {
      throw new VideoToGifError('FFmpeg completed without generating GIF output file.', 'OUTPUT_NOT_FOUND', 500);
    }

    if (!gifBuffer || gifBuffer.length === 0) {
      throw new VideoToGifError('FFmpeg produced an empty GIF file.', 'EMPTY_OUTPUT', 500);
    }

    return gifBuffer;
  } catch (err) {
    if (err instanceof VideoToGifError) {
      throw err;
    }
    console.error('[videoToGif.service ERROR] Uncaught error:', err);
    throw new VideoToGifError(err.message || 'Video to GIF conversion failed.', 'EXECUTION_FAILED', 500);
  } finally {
    // ALWAYS clean up all 3 temporary files
    await safeDeleteFile(inputPath);
    await safeDeleteFile(palettePath);
    await safeDeleteFile(outputPath);
  }
}
