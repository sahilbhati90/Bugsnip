/**
 * Validates uploaded file for PDF type and size constraints.
 * @param {File|Blob} file 
 * @param {Object} [options]
 * @param {number} [options.maxSizeMB=20] Max allowed size in megabytes
 * @returns {{ valid: boolean, error?: string }}
 */
export function validatePdfFile(file, { maxSizeMB = 20 } = {}) {
  if (!file) {
    return { valid: false, error: 'No file provided. Please select a PDF file.' };
  }

  const fileName = file.name || '';
  const fileType = file.type || '';
  const fileSize = file.size || 0;

  const isPdfType = fileType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  if (!isPdfType) {
    return { valid: false, error: 'Invalid file format. Only PDF files (.pdf) are allowed.' };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (fileSize > maxSizeBytes) {
    return { valid: false, error: `File size exceeds maximum limit of ${maxSizeMB}MB.` };
  }

  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded file is empty (0 bytes).' };
  }

  return { valid: true };
}

/**
 * Validates uploaded file for Office document conversions (PDF -> DOCX or DOCX -> PDF).
 * @param {File|Blob} file 
 * @param {'pdf-to-word'|'word-to-pdf'} direction 
 * @param {Object} [options]
 * @param {number} [options.maxSizeMB=20]
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateOfficeFile(file, direction, { maxSizeMB = 20 } = {}) {
  if (!file) {
    return { valid: false, error: 'No file provided.' };
  }

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();
  const fileSize = file.size || 0;

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (fileSize > maxSizeBytes) {
    return { valid: false, error: `File size exceeds maximum limit of ${maxSizeMB}MB.` };
  }

  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded file is empty (0 bytes).' };
  }

  if (direction === 'pdf-to-word') {
    const isPdf = fileType === 'application/pdf' || fileName.endsWith('.pdf');
    if (!isPdf) {
      return { valid: false, error: 'Invalid file format. "PDF to Word" requires a PDF file (.pdf).' };
    }
  } else if (direction === 'word-to-pdf') {
    const wordMimeTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'application/docx'
    ];
    const isWord = wordMimeTypes.includes(fileType) || fileName.endsWith('.docx') || fileName.endsWith('.doc');
    if (!isWord) {
      return { valid: false, error: 'Invalid file format. "Word to PDF" requires a Microsoft Word document (.docx or .doc).' };
    }
  } else {
    return { valid: false, error: 'Invalid conversion direction specified.' };
  }

  return { valid: true };
}

/**
 * Validates uploaded audio files (.mp3, .wav, .aac, .m4a, .ogg, .flac).
 * @param {File|Blob} file 
 * @param {Object} [options]
 * @param {number} [options.maxSizeMB=50] Max allowed size in megabytes
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateAudioFile(file, { maxSizeMB = 50 } = {}) {
  if (!file) {
    return { valid: false, error: 'No audio file provided. Please select an audio file.' };
  }

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();
  const fileSize = file.size || 0;

  const allowedExtensions = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];
  const allowedMimeTypes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/aac',
    'audio/x-aac',
    'audio/mp4',
    'audio/x-m4a',
    'audio/m4a',
    'audio/ogg',
    'audio/flac',
    'audio/x-flac',
    'application/octet-stream',
  ];

  const hasAllowedExt = allowedExtensions.some(ext => fileName.endsWith(ext));
  const hasAllowedMime = allowedMimeTypes.includes(fileType);

  if (!hasAllowedExt && !hasAllowedMime) {
    return { 
      valid: false, 
      error: 'Invalid audio format. Please upload an MP3, WAV, AAC, M4A, OGG, or FLAC file.' 
    };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (fileSize > maxSizeBytes) {
    return { valid: false, error: `Audio file size exceeds maximum limit of ${maxSizeMB}MB.` };
  }

  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded audio file is empty (0 bytes).' };
  }

  return { valid: true };
}

/**
 * Validates uploaded video files (.mp4, .webm, .mov, .mkv).
 * @param {File|Blob} file 
 * @param {Object} [options]
 * @param {number} [options.maxSizeMB=100] Max allowed size in megabytes
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateVideoFile(file, { maxSizeMB = 100 } = {}) {
  if (!file) {
    return { valid: false, error: 'No video file provided. Please select a video file.' };
  }

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();
  const fileSize = file.size || 0;

  const allowedExtensions = ['.mp4', '.webm', '.mov', '.mkv'];
  const allowedMimeTypes = [
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-matroska',
    'application/octet-stream',
  ];

  const hasAllowedExt = allowedExtensions.some(ext => fileName.endsWith(ext));
  const hasAllowedMime = allowedMimeTypes.includes(fileType);

  if (!hasAllowedExt && !hasAllowedMime) {
    return { 
      valid: false, 
      error: 'Invalid video format. Please upload an MP4 or WebM video file.' 
    };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (fileSize > maxSizeBytes) {
    return { valid: false, error: `Video file size exceeds maximum limit of ${maxSizeMB}MB.` };
  }

  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded video file is empty (0 bytes).' };
  }

  return { valid: true };
}

/**
 * Validates uploaded SVG files.
 * @param {File|Blob} file 
 * @param {Object} [options]
 * @param {number} [options.maxSizeMB=15] Max allowed size in megabytes
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateSvgFile(file, { maxSizeMB = 15 } = {}) {
  if (!file) {
    return { valid: false, error: 'No SVG file provided. Please select an SVG file.' };
  }

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();
  const fileSize = file.size || 0;

  const isSvg = fileType.includes('svg') || fileName.endsWith('.svg');
  if (!isSvg) {
    return { valid: false, error: 'Invalid file format. Only vector SVG files (.svg) are allowed.' };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (fileSize > maxSizeBytes) {
    return { valid: false, error: `SVG file size exceeds maximum limit of ${maxSizeMB}MB.` };
  }

  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded SVG file is empty (0 bytes).' };
  }

  return { valid: true };
}

/**
 * Validates uploaded PNG files.
 * @param {File|Blob} file 
 * @param {Object} [options]
 * @param {number} [options.maxSizeMB=20] Max allowed size in megabytes
 * @returns {{ valid: boolean, error?: string }}
 */
export function validatePngFile(file, { maxSizeMB = 20 } = {}) {
  if (!file) {
    return { valid: false, error: 'No PNG file provided. Please select a PNG file.' };
  }

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();
  const fileSize = file.size || 0;

  const isPng = fileType === 'image/png' || fileName.endsWith('.png');
  if (!isPng) {
    return { valid: false, error: 'Invalid file format. Only PNG images (.png) are allowed.' };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (fileSize > maxSizeBytes) {
    return { valid: false, error: `PNG image size exceeds maximum limit of ${maxSizeMB}MB.` };
  }

  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded PNG file is empty (0 bytes).' };
  }

  return { valid: true };
}

/**
 * Validates an image file for SVG <-> PNG conversion mode.
 * @param {File|Blob} file 
 * @param {'svg-to-png'|'png-to-svg'} mode 
 * @param {Object} [options]
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateSvgOrPngFile(file, mode, options = {}) {
  if (mode === 'svg-to-png') {
    return validateSvgFile(file, options);
  } else if (mode === 'png-to-svg') {
    return validatePngFile(file, options);
  }
  return { valid: false, error: 'Invalid conversion mode specified.' };
}



