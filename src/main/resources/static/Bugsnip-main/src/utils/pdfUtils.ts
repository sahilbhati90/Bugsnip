/**
 * Helper functions and Wasm wrappers for PDF processing.
 */

export interface PDFMetadata {
  fileName: string;
  fileSize: number;
  pageCount?: number;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export async function mergePdfFiles(files: File[]): Promise<Uint8Array> {
  // Client-side WebAssembly / PDF-lib merger placeholder implementation
  console.log(`Merging ${files.length} PDF files locally in browser...`);
  return new Uint8Array();
}
