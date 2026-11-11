import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { safeDeleteFile } from './tempCleanup.js';

const execFileAsync = promisify(execFile);

let cachedFfmpegExecutable = null;
let cachedFfprobeExecutable = null;

/**
 * Searches for ffmpeg/ffprobe executable across PATH and standard Windows install directories.
 * @param {'ffmpeg'|'ffprobe'} toolName
 * @returns {Promise<string>}
 */
async function findBinaryExecutable(toolName) {
  const isWin = process.platform === 'win32';
  const exeName = isWin ? `${toolName}.exe` : toolName;

  // 1. Try directly on system PATH
  try {
    const { stdout } = await execFileAsync(toolName, ['-version'], { windowsHide: true });
    const version = (stdout || '').split('\n')[0].trim();
    console.log(`[FFmpegDetection] ${toolName} binary detected and active on PATH: ${toolName} (${version})`);
    return toolName;
  } catch (err) {
    // Not directly on PATH, check candidate paths
  }

  const candidatePaths = [];

  if (isWin) {
    // Check standard Windows directories
    candidatePaths.push(
      `C:\\ffmpeg\\bin\\${exeName}`,
      `C:\\Program Files\\ffmpeg\\bin\\${exeName}`,
      `C:\\Program Files (x86)\\ffmpeg\\bin\\${exeName}`,
      `C:\\ProgramData\\chocolatey\\bin\\${exeName}`
    );

    // Check WinGet Links and Packages
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      candidatePaths.push(
        path.join(localAppData, 'Microsoft', 'WinGet', 'Links', exeName)
      );

      // Scan WinGet Packages directory (e.g. Gyan.FFmpeg)
      const wingetPackagesDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
      try {
        const pkgDirs = await fs.readdir(wingetPackagesDir).catch(() => []);
        for (const pkgDir of pkgDirs) {
          if (pkgDir.toLowerCase().includes('ffmpeg')) {
            const pkgPath = path.join(wingetPackagesDir, pkgDir);
            const subDirs = await fs.readdir(pkgPath).catch(() => []);
            for (const subDir of subDirs) {
              const binPath = path.join(pkgPath, subDir, 'bin', exeName);
              candidatePaths.push(binPath);
            }
            candidatePaths.push(path.join(pkgPath, 'bin', exeName));
            candidatePaths.push(path.join(pkgPath, exeName));
          }
        }
      } catch (e) {
        // Ignore read error
      }
    }
  } else {
    candidatePaths.push(
      `/usr/bin/${toolName}`,
      `/usr/local/bin/${toolName}`,
      `/opt/homebrew/bin/${toolName}`
    );
  }

  for (const cmd of candidatePaths) {
    try {
      await fs.access(cmd);
      const { stdout } = await execFileAsync(cmd, ['-version'], { windowsHide: true });
      const version = (stdout || '').split('\n')[0].trim();
      console.log(`[FFmpegDetection] ${toolName} binary detected and active: ${cmd} (${version})`);
      return cmd;
    } catch (err) {
      // Candidate not found or not executable
    }
  }

  const err = new Error(
    `${toolName} is not installed or not available on the system PATH. Please install ${toolName} (ffmpeg suite).`
  );
  err.code = `${toolName.toUpperCase()}_NOT_INSTALLED`;
  err.statusCode = 503;
  throw err;
}

/**
 * Detects the available ffmpeg executable.
 * @returns {Promise<string>}
 */
export async function findFfmpegExecutable() {
  if (cachedFfmpegExecutable) {
    return cachedFfmpegExecutable;
  }
  cachedFfmpegExecutable = await findBinaryExecutable('ffmpeg');
  return cachedFfmpegExecutable;
}

/**
 * Detects the available ffprobe executable.
 * @returns {Promise<string>}
 */
export async function findFfprobeExecutable() {
  if (cachedFfprobeExecutable) {
    return cachedFfprobeExecutable;
  }
  cachedFfprobeExecutable = await findBinaryExecutable('ffprobe');
  return cachedFfprobeExecutable;
}

/**
 * Extracts duration and format name of media buffer using ffprobe.
 * @param {Buffer} inputBuffer 
 * @param {string} [extHint='media']
 * @returns {Promise<{ duration: number, formatName: string, streams: Array<any> }>}
 */
export async function getMediaMetadata(inputBuffer, extHint = 'media') {
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    const err = new Error('Input media buffer is empty or invalid.');
    err.code = 'EMPTY_FILE';
    err.statusCode = 400;
    throw err;
  }

  const ffprobeCmd = await findFfprobeExecutable();
  const tmpDir = path.resolve(process.cwd(), 'server-tools/tmp');
  await fs.mkdir(tmpDir, { recursive: true });

  const uniqueId = crypto.randomUUID();
  const tempFilePath = path.join(tmpDir, `probe-${uniqueId}.${extHint}`);

  try {
    await fs.writeFile(tempFilePath, inputBuffer);

    const args = [
      '-v', 'error',
      '-show_entries', 'format=duration,format_name:stream=codec_type,width,height,r_frame_rate',
      '-of', 'json',
      tempFilePath
    ];

    const { stdout, stderr } = await execFileAsync(ffprobeCmd, args, { timeout: 30000, windowsHide: true });
    
    let metadata;
    try {
      metadata = JSON.parse(stdout);
    } catch (parseErr) {
      const err = new Error('Failed to parse media metadata from ffprobe output.');
      err.code = 'INVALID_MEDIA';
      err.statusCode = 400;
      throw err;
    }

    const durationStr = metadata?.format?.duration;
    const formatName = metadata?.format?.format_name || '';
    const streams = metadata?.streams || [];
    const duration = parseFloat(durationStr);

    if (isNaN(duration) || duration <= 0) {
      const err = new Error('Could not determine a valid duration for this media file. The file may be corrupt or unsupported.');
      err.code = 'INVALID_MEDIA';
      err.statusCode = 400;
      throw err;
    }

    return { duration, formatName, streams };
  } catch (err) {
    if (err.statusCode) {
      throw err;
    }

    const stderrMsg = (err.stderr || err.message || '').toString().trim();
    if (stderrMsg.toLowerCase().includes('invalid data') || stderrMsg.toLowerCase().includes('unknown format')) {
      const invalidErr = new Error('Invalid or corrupted media file format.');
      invalidErr.code = 'INVALID_MEDIA';
      invalidErr.statusCode = 400;
      throw invalidErr;
    }

    const execErr = new Error(`Failed to inspect media file: ${stderrMsg || 'Unknown error'}`);
    execErr.code = 'EXECUTION_FAILED';
    execErr.statusCode = 500;
    throw execErr;
  } finally {
    await safeDeleteFile(tempFilePath);
  }
}

/**
 * Returns media duration in seconds using ffprobe.
 * @param {Buffer} inputBuffer 
 * @param {string} [extHint='media']
 * @returns {Promise<number>}
 */
export async function getMediaDuration(inputBuffer, extHint = 'media') {
  const { duration } = await getMediaMetadata(inputBuffer, extHint);
  return duration;
}
