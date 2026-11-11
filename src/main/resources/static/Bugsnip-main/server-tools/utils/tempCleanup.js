import fs from 'fs/promises';

/**
 * Safely deletes a file from disk without throwing errors if the file does not exist.
 * @param {string} filePath 
 */
export async function safeDeleteFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`[safeDeleteFile] Failed to delete temp file ${filePath}:`, err.message);
    }
  }
}
