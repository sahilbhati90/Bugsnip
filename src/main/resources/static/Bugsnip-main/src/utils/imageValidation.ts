/**
 * Image byte-structure and canvas integrity validation utilities.
 * Performs deterministic file-level header and footer checks to detect
 * truncated or corrupted image uploads before canvas/decoding work begins.
 */

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  format?: 'JPEG' | 'PNG' | 'WEBP' | 'GIF' | 'SVG' | 'AVIF' | 'UNKNOWN';
}

/**
 * Validates a File or Blob by inspecting raw byte signatures and structural bounds.
 * Runs deterministically in under 1ms.
 */
export async function validateImageFile(file: File | Blob): Promise<ImageValidationResult> {
  if (!file || file.size === 0) {
    return {
      valid: false,
      error: 'The uploaded file is empty.',
      format: 'UNKNOWN'
    };
  }

  // Handle SVG text validation
  const fileName = (file as File).name?.toLowerCase() || '';
  const fileType = file.type?.toLowerCase() || '';
  if (fileType.includes('svg') || fileName.endsWith('.svg')) {
    try {
      const text = await file.text();
      return validateSvgText(text);
    } catch {
      return {
        valid: false,
        error: 'This SVG file appears to be incomplete or corrupted.',
        format: 'SVG'
      };
    }
  }

  try {
    const buffer = await file.arrayBuffer();
    return validateImageBuffer(buffer, fileType, fileName);
  } catch (err: any) {
    return {
      valid: false,
      error: 'Failed to read image data. The file may be incomplete or corrupted.',
      format: 'UNKNOWN'
    };
  }
}

/**
 * Validates an ArrayBuffer based on binary format specifications.
 */
export function validateImageBuffer(
  buffer: ArrayBuffer,
  mimeTypeHint?: string,
  fileNameHint?: string
): ImageValidationResult {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;

  if (len < 4) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'UNKNOWN'
    };
  }

  // 1. JPEG Detection & Validation
  // Magic: SOI (0xFF, 0xD8)
  if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
    return validateJpegBytes(bytes);
  }

  // 2. PNG Detection & Validation
  // Magic: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (
    len >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4E &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0D &&
    bytes[5] === 0x0A &&
    bytes[6] === 0x1A &&
    bytes[7] === 0x0A
  ) {
    return validatePngBytes(bytes);
  }

  // 3. WebP Detection & Validation
  // Magic: "RIFF" at 0..3, "WEBP" at 8..11
  if (
    len >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return validateWebpBytes(bytes);
  }

  // 4. GIF Detection & Validation
  // Magic: "GIF87a" or "GIF89a"
  if (
    len >= 6 &&
    bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
  ) {
    return validateGifBytes(bytes);
  }

  // 5. AVIF / ISOBMFF Box Validation
  if (
    len >= 12 &&
    bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70 // "ftyp"
  ) {
    return validateAvifBytes(bytes);
  }

  // Fallback / Hint Check for formats without matching headers
  if (mimeTypeHint?.includes('jpeg') || mimeTypeHint?.includes('jpg') || fileNameHint?.match(/\.jpe?g$/i)) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'JPEG'
    };
  }

  if (mimeTypeHint?.includes('png') || fileNameHint?.match(/\.png$/i)) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'PNG'
    };
  }

  if (mimeTypeHint?.includes('webp') || fileNameHint?.match(/\.webp$/i)) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'WEBP'
    };
  }

  return {
    valid: true,
    format: 'UNKNOWN'
  };
}

/**
 * Validates JPEG byte structure.
 * Every valid JPEG stream starts with SOI (0xFF, 0xD8) and terminates with EOI (0xFF, 0xD9).
 * If the EOI marker is absent near the end of the file, the image is truncated.
 */
function validateJpegBytes(bytes: Uint8Array): ImageValidationResult {
  const len = bytes.length;
  if (len < 4) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'JPEG'
    };
  }

  // Scan backwards through the last 128 bytes for the EOI marker (0xFF, 0xD9)
  const searchWindow = Math.min(len, 128);
  let hasEOI = false;
  for (let i = len - 2; i >= len - searchWindow; i--) {
    if (bytes[i] === 0xFF && bytes[i + 1] === 0xD9) {
      hasEOI = true;
      break;
    }
  }

  if (!hasEOI) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'JPEG'
    };
  }

  return {
    valid: true,
    format: 'JPEG'
  };
}

/**
 * Validates PNG byte structure.
 * PNG files must conclude with the 12-byte IEND chunk (chunk type 0x49 0x45 0x4E 0x44).
 */
function validatePngBytes(bytes: Uint8Array): ImageValidationResult {
  const len = bytes.length;
  // Smallest possible valid PNG is 57 bytes (signature + IHDR + IDAT + IEND)
  if (len < 45) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'PNG'
    };
  }

  // Scan backwards in the trailing 64 bytes for "IEND" (0x49 0x45 0x4E 0x44)
  const searchWindow = Math.min(len - 4, 64);
  let hasIEND = false;
  for (let i = len - 4; i >= len - searchWindow; i--) {
    if (
      bytes[i] === 0x49 &&
      bytes[i + 1] === 0x45 &&
      bytes[i + 2] === 0x4E &&
      bytes[i + 3] === 0x44
    ) {
      hasIEND = true;
      break;
    }
  }

  if (!hasIEND) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'PNG'
    };
  }

  return {
    valid: true,
    format: 'PNG'
  };
}

/**
 * Validates WebP byte structure.
 * RIFF container declares the file payload size at offset 4..7 (little endian).
 */
function validateWebpBytes(bytes: Uint8Array): ImageValidationResult {
  const len = bytes.length;
  if (len < 12) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'WEBP'
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const declaredRiffSize = view.getUint32(4, true);
  const expectedTotalSize = declaredRiffSize + 8;

  // WebP/RIFF chunks may have 1-byte padding for 2-byte alignment
  if (len < expectedTotalSize - 1) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'WEBP'
    };
  }

  return {
    valid: true,
    format: 'WEBP'
  };
}

/**
 * Validates GIF byte structure.
 * GIF files must end with trailer byte 0x3B (';').
 */
function validateGifBytes(bytes: Uint8Array): ImageValidationResult {
  const len = bytes.length;
  if (len < 14) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'GIF'
    };
  }

  const searchWindow = Math.min(len, 32);
  let hasTrailer = false;
  for (let i = len - 1; i >= len - searchWindow; i--) {
    if (bytes[i] === 0x3B) {
      hasTrailer = true;
      break;
    }
  }

  if (!hasTrailer) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'GIF'
    };
  }

  return {
    valid: true,
    format: 'GIF'
  };
}

/**
 * Validates AVIF / ISOBMFF byte structure.
 */
function validateAvifBytes(bytes: Uint8Array): ImageValidationResult {
  const len = bytes.length;
  if (len < 16) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'AVIF'
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const boxSize = view.getUint32(0, false); // big-endian
  if (boxSize > len || boxSize < 8) {
    return {
      valid: false,
      error: 'This image file appears to be incomplete or corrupted.',
      format: 'AVIF'
    };
  }

  return {
    valid: true,
    format: 'AVIF'
  };
}

/**
 * Validates SVG markup structure.
 */
export function validateSvgText(text: string): ImageValidationResult {
  const trimmed = text.trim();
  if (
    !trimmed.includes('<svg') ||
    (!trimmed.includes('</svg>') && !trimmed.includes('/>'))
  ) {
    return {
      valid: false,
      error: 'This SVG file appears to be incomplete or corrupted.',
      format: 'SVG'
    };
  }

  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'image/svg+xml');
      const parserError = doc.querySelector('parsererror');
      if (parserError) {
        return {
          valid: false,
          error: 'This SVG file contains syntax or formatting errors.',
          format: 'SVG'
        };
      }
    } catch {
      // Fallback if DOMParser throws
    }
  }

  return {
    valid: true,
    format: 'SVG'
  };
}

/**
 * Heuristic canvas pixel check: Samples the bottom strip of the canvas
 * to detect suspicious uniform blank bands caused by fault-tolerant decoders.
 */
export function validateCanvasImageData(
  canvas: HTMLCanvasElement,
  options: { stripPercent?: number } = {}
): ImageValidationResult {
  if (!canvas || canvas.width <= 0 || canvas.height <= 0) {
    return { valid: false, error: 'Invalid canvas dimensions.' };
  }

  const width = canvas.width;
  const height = canvas.height;
  if (height < 30 || width < 30) {
    return { valid: true };
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d');
  if (!ctx) {
    return { valid: true };
  }

  try {
    const stripPercent = options.stripPercent || 0.08;
    const stripHeight = Math.max(3, Math.min(50, Math.floor(height * stripPercent)));
    const stripY = height - stripHeight;

    const bottomData = ctx.getImageData(0, stripY, width, stripHeight).data;
    const firstR = bottomData[0];
    const firstG = bottomData[1];
    const firstB = bottomData[2];
    const firstA = bottomData[3];

    // Check if entire bottom strip is 100% monochromatic
    let isStripMonochrome = true;
    for (let i = 4; i < bottomData.length; i += 4) {
      if (
        Math.abs(bottomData[i] - firstR) > 2 ||
        Math.abs(bottomData[i + 1] - firstG) > 2 ||
        Math.abs(bottomData[i + 2] - firstB) > 2 ||
        Math.abs(bottomData[i + 3] - firstA) > 2
      ) {
        isStripMonochrome = false;
        break;
      }
    }

    if (isStripMonochrome && firstR > 240 && firstG > 240 && firstB > 240) {
      // If bottom strip is pure white, verify if top portion contains non-white content
      const sampleY = Math.floor(height * 0.2);
      const sampleData = ctx.getImageData(0, sampleY, width, Math.min(10, height - sampleY)).data;
      let topHasVariance = false;
      for (let i = 0; i < sampleData.length; i += 4) {
        if (sampleData[i] < 235 || sampleData[i + 1] < 235 || sampleData[i + 2] < 235) {
          topHasVariance = true;
          break;
        }
      }

      if (topHasVariance) {
        return {
          valid: false,
          error: 'This image appears to have truncated rendering (blank bottom area).'
        };
      }
    }
  } catch {
    // Cross-origin or read failure - do not block
  }

  return { valid: true };
}

/**
 * Validates HEIC / HEIF file by inspecting the ISOBMFF "ftyp" box header and brand signatures.
 */
export async function validateHeicFile(file: File | Blob): Promise<ImageValidationResult> {
  if (!file || file.size === 0) {
    return {
      valid: false,
      error: 'The uploaded file is empty.',
      format: 'UNKNOWN'
    };
  }

  try {
    // Slice first 128 bytes for fast header inspection
    const headerSlice = file.slice(0, 128);
    const buffer = await headerSlice.arrayBuffer();
    return validateHeicBuffer(buffer);
  } catch {
    return {
      valid: false,
      error: 'Failed to read file data. The HEIC file may be incomplete or corrupted.',
      format: 'UNKNOWN'
    };
  }
}

/**
 * Validates ArrayBuffer for HEIC / HEIF ISOBMFF ftyp header signatures.
 */
export function validateHeicBuffer(buffer: ArrayBuffer): ImageValidationResult {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;

  if (len < 12) {
    return {
      valid: false,
      error: 'The uploaded file is too small to be a valid HEIC/HEIF image.',
      format: 'UNKNOWN'
    };
  }

  // Check for "ftyp" box at bytes 4..7
  const isFtyp = bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  if (!isFtyp) {
    return {
      valid: false,
      error: 'Invalid file signature. The uploaded file does not contain a valid HEIC/HEIF ftyp header.',
      format: 'UNKNOWN'
    };
  }

  // Convert first 64 bytes to string to search for HEIC brand identifiers
  let headerStr = '';
  const searchLen = Math.min(len, 64);
  for (let i = 0; i < searchLen; i++) {
    headerStr += String.fromCharCode(bytes[i]);
  }

  const heicBrands = ['heic', 'heix', 'hevc', 'mif1', 'msf1', 'heis', 'hevm', 'hev1', 'avic', 'heim'];
  const hasHeicBrand = heicBrands.some((brand) => headerStr.includes(brand));

  if (!hasHeicBrand) {
    return {
      valid: false,
      error: 'Unrecognized ISOBMFF header. The uploaded file does not contain a recognized HEIC/HEIF brand signature.',
      format: 'UNKNOWN'
    };
  }

  return {
    valid: true,
    format: 'UNKNOWN' // or HEIC
  };
}

