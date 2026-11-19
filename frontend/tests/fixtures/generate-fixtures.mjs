import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = __dirname;

if (!fs.existsSync(FIXTURES_DIR)) {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
}

// 1. Generate Valid PDF
async function generateValidPdf() {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([400, 400]);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  page.drawText('Bugsnip Automated Test PDF Document', {
    x: 30,
    y: 350,
    size: 16,
    font,
    color: rgb(0.1, 0.5, 0.9),
  });
  page.drawText('This is a valid test PDF used for automated end-to-end testing.', {
    x: 30,
    y: 320,
    size: 11,
    color: rgb(0.2, 0.2, 0.2),
  });
  page.drawRectangle({
    x: 30,
    y: 100,
    width: 340,
    height: 180,
    color: rgb(0.95, 0.95, 0.95),
    borderColor: rgb(0.8, 0.8, 0.8),
    borderWidth: 1,
  });
  page.drawText('Paragraph 1: Testing text extraction and markdown conversion.\nParagraph 2: Vector stream compression validation.', {
    x: 45,
    y: 240,
    size: 10,
    color: rgb(0.3, 0.3, 0.3),
  });
  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// 2. Generate Valid DOCX
async function generateValidDocx() {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:r>
        <w:t>Bugsnip Automated Test Word Document</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:t>This is a valid DOCX document for office conversion test verification.</w:t>
      </w:r>
    </w:p>
  </w:body>
</w:document>`
  );

  return await zip.generateAsync({ type: 'nodebuffer' });
}

// 3. Generate Valid WAV Audio (1 sec, 8000Hz, 8-bit mono sine wave)
function generateValidWav() {
  const sampleRate = 8000;
  const durationSec = 1;
  const numSamples = sampleRate * durationSec;
  const headerByteLength = 44;
  const totalLength = headerByteLength + numSamples;
  const buffer = Buffer.alloc(totalLength);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(totalLength - 8, 4);
  buffer.write('WAVE', 8);

  // fmt chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // subchunk1 size (16 for PCM)
  buffer.writeUInt16LE(1, 20); // audio format (1 = PCM)
  buffer.writeUInt16LE(1, 22); // num channels (1 = mono)
  buffer.writeUInt32LE(sampleRate, 24); // sample rate
  buffer.writeUInt32LE(sampleRate * 1, 28); // byte rate (sampleRate * numChannels * bitsPerSample/8)
  buffer.writeUInt16LE(1, 32); // block align
  buffer.writeUInt16LE(8, 34); // bits per sample (8-bit)

  // data chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples, 40);

  // 440 Hz Sine Wave
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.sin(2 * Math.PI * 440 * t);
    buffer.writeUInt8(Math.floor((sample + 1) * 127.5), headerByteLength + i);
  }

  return buffer;
}

// 4. Generate Valid Small MP3
function generateValidMp3() {
  // Use ffmpeg if available or synthesize frames
  const targetPath = path.join(FIXTURES_DIR, 'valid.mp3');
  try {
    execSync('ffmpeg -f lavfi -i "sine=frequency=440:duration=1" -b:a 128k -y "' + targetPath + '"', { stdio: 'pipe' });
    return fs.readFileSync(targetPath);
  } catch (e) {
    const frameLength = 417;
    const numFrames = 10;
    const buffer = Buffer.alloc(frameLength * numFrames);
    for (let f = 0; f < numFrames; f++) {
      const offset = f * frameLength;
      buffer[offset] = 0xff;
      buffer[offset + 1] = 0xfb;
      buffer[offset + 2] = 0x90;
      buffer[offset + 3] = 0x64;
    }
    return buffer;
  }
}

// 5. Generate Valid Small MP4 Video
function generateValidMp4() {
  const targetPath = path.join(FIXTURES_DIR, 'valid.mp4');
  try {
    execSync('ffmpeg -f lavfi -i testsrc=duration=2:size=320x240:rate=15 -c:v libx264 -pix_fmt yuv420p -y "' + targetPath + '"', { stdio: 'pipe' });
    return fs.readFileSync(targetPath);
  } catch (e) {
    console.warn('ffmpeg video generation fallback used.');
    return fs.existsSync(targetPath) ? fs.readFileSync(targetPath) : Buffer.alloc(100);
  }
}

// 6. Generate Valid PNG (128x128 RGBA image)
async function generateValidPng() {
  return await sharp({
    create: {
      width: 128,
      height: 128,
      channels: 4,
      background: { r: 255, g: 87, b: 34, alpha: 1 }
    }
  }).png().toBuffer();
}

// 6b. Generate Valid Transparent PNG (128x128 RGBA image with alpha transparency)
async function generateValidTransparentPng() {
  return await sharp({
    create: {
      width: 128,
      height: 128,
      channels: 4,
      background: { r: 255, g: 87, b: 34, alpha: 0.5 }
    }
  }).png().toBuffer();
}

// 6c. Generate Valid WebP (128x128 WebP image)
async function generateValidWebp() {
  return await sharp({
    create: {
      width: 128,
      height: 128,
      channels: 3,
      background: { r: 9, g: 17, b: 36 }
    }
  }).webp({ quality: 85 }).toBuffer();
}

// 7. Generate Valid JPG (128x128 JPEG image)
async function generateValidJpg() {
  return await sharp({
    create: {
      width: 128,
      height: 128,
      channels: 3,
      background: { r: 9, g: 17, b: 36 }
    }
  }).jpeg({ quality: 90 }).toBuffer();
}

// 8. Generate Valid SVG
function generateValidSvg() {
  const svgText = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" fill="#091124" rx="20"/>
  <circle cx="100" cy="90" r="50" fill="#FF5722"/>
  <polygon points="100,55 125,115 75,115" fill="#FFFFFF"/>
  <text x="100" y="165" font-family="sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF" text-anchor="middle">BUGSNIP SVG</text>
</svg>`;
  return Buffer.from(svgText, 'utf-8');
}

export async function generateAllFixtures() {
  console.log('Generating reproducible test fixtures in:', FIXTURES_DIR);

  // 1. Generate Valid Files
  const validPdf = await generateValidPdf();
  const validDocx = await generateValidDocx();
  const validWav = generateValidWav();
  const validMp3 = generateValidMp3();
  const validMp4 = generateValidMp4();
  const validPng = await generateValidPng();
  const validTransparentPng = await generateValidTransparentPng();
  const validWebp = await generateValidWebp();
  const validJpg = await generateValidJpg();
  const validSvg = generateValidSvg();

  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.pdf'), validPdf);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.docx'), validDocx);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.wav'), validWav);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.mp3'), validMp3);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.mp4'), validMp4);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.png'), validPng);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid-transparent.png'), validTransparentPng);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.webp'), validWebp);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.jpg'), validJpg);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'valid.svg'), validSvg);

  // 2. Generate Corrupted / Truncated Files (~60% byte length or truncated structure)
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.pdf'), validPdf.subarray(0, Math.floor(validPdf.length * 0.6)));
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.docx'), validDocx.subarray(0, Math.floor(validDocx.length * 0.5)));
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.wav'), validWav.subarray(0, 30)); // incomplete wav header
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.mp3'), Buffer.from([0xff, 0xfb, 0x00, 0x00, 0x12, 0x34])); // bad frame
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.mp4'), validMp4.subarray(0, Math.floor(validMp4.length * 0.4)));
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.png'), validPng.subarray(0, validPng.length - 12)); // stripped IEND chunk
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.jpg'), validJpg.subarray(0, validJpg.length - 10)); // stripped EOI marker
  fs.writeFileSync(path.join(FIXTURES_DIR, 'corrupted.svg'), Buffer.from('<svg width="100" height="100"><rect width="50"', 'utf-8')); // unclosed svg

  // 3. Generate Empty (0-byte) Files
  const emptyBuffer = Buffer.alloc(0);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.pdf'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.docx'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.wav'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.mp3'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.mp4'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.png'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.jpg'), emptyBuffer);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'empty.svg'), emptyBuffer);

  // 4. Generate Misleading Extension Files (Plain text files with fake binary extensions)
  const fakeTextContent = Buffer.from('This is a plain ASCII text file pretending to have a binary extension for testing validation.', 'utf-8');
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-pdf.pdf'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-docx.docx'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-audio.mp3'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-audio.wav'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-video.mp4'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-image.png'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-image.jpg'), fakeTextContent);
  fs.writeFileSync(path.join(FIXTURES_DIR, 'fake-vector.svg'), fakeTextContent);

  // Also standard wrong-type text file
  fs.writeFileSync(path.join(FIXTURES_DIR, 'wrong-file.txt'), Buffer.from('Plain text file with .txt extension', 'utf-8'));

  console.log('All fixtures generated successfully!');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateAllFixtures().catch((err) => {
    console.error('Failed to generate fixtures:', err);
    process.exit(1);
  });
}
