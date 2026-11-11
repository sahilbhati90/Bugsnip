import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Tool: PDF to Word / Word to PDF (/student/pdf-word-converter)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/pdf-word-converter');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: PDF to Word - Upload valid PDF -> dropzone accepts file', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const fileInput = page.locator('#pdf2word-file-input');
    await fileInput.setInputFiles(validPdfPath);

    // Verify dropzone or workspace is rendered
    await expect(page.locator('#pdf2word-dropzone')).toBeVisible();
  });

  test('TC-2: Word to PDF - Switch tab, verify Word to PDF mode activates', async ({ page }) => {
    const tabWordToPdf = page.locator('#tab-btn-word2pdf');
    await tabWordToPdf.click();
    await expect(tabWordToPdf).toHaveClass(/bg-emerald-500/);
  });

  test('TC-3: Concurrency - 3 simultaneous PDF to Word requests to /api/office/convert complete successfully', async ({ request }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const fileBuffer = fs.readFileSync(validPdfPath);

    const makeRequest = async (index: number) => {
      const response = await request.post('/api/office/convert', {
        headers: {
          'Origin': 'http://localhost:4321',
          'Referer': 'http://localhost:4321/student/pdf-word-converter',
        },
        multipart: {
          file: {
            name: `concurrent-doc-${index}.pdf`,
            mimeType: 'application/pdf',
            buffer: fileBuffer,
          },
          direction: 'pdf-to-word',
        },
      });
      expect(response.status()).toBe(200);
      const resBody = await response.body();
      expect(resBody.length).toBeGreaterThan(0);
      return { index, status: response.status(), length: resBody.length };
    };

    const results = await Promise.all([
      makeRequest(1),
      makeRequest(2),
      makeRequest(3),
    ]);

    expect(results).toHaveLength(3);
    results.forEach((res) => {
      expect(res.status).toBe(200);
      expect(res.length).toBeGreaterThan(0);
    });
  });

  test('TC-4: 301 Redirect - /tools/pdf-to-word redirects to /student/pdf-word-converter', async ({ page, request }) => {
    const res = await request.get('/tools/pdf-to-word', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/student/pdf-word-converter');

    await page.goto('/tools/pdf-to-word');
    await expect(page).toHaveURL(/.*\/student\/pdf-word-converter/);
  });
});
