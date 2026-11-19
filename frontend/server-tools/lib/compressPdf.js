/**
 * Client-side helper function to upload a PDF file for SSR compression.
 * @param {File} file 
 * @param {'low'|'medium'|'high'} [compressionLevel='medium'] 
 * @returns {Promise<{ blob: Blob, originalSize: number, compressedSize: number }>}
 */
export async function compressPdfClient(file, compressionLevel = 'medium') {
  if (!file) {
    throw new Error('Please select a valid PDF file to compress.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('compressionLevel', compressionLevel);

  const response = await fetch('/api/pdf/compress', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let errorMsg = `PDF compression failed with status ${response.status}.`;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) {
        errorMsg = errorJson.error;
      }
    } catch (err) {
      // Non-JSON error response
    }
    throw new Error(errorMsg);
  }

  const blob = await response.blob();
  const headerOriginal = response.headers.get('X-Original-Size');
  const headerCompressed = response.headers.get('X-Compressed-Size');

  const originalSize = headerOriginal ? parseInt(headerOriginal, 10) : file.size;
  const compressedSize = headerCompressed ? parseInt(headerCompressed, 10) : blob.size;

  return {
    blob,
    originalSize,
    compressedSize,
  };
}
