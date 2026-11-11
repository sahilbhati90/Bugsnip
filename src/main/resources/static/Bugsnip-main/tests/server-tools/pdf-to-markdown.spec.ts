import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Server Tool: PDF to Markdown (/dev/pdf-to-markdown)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dev/pdf-to-markdown');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: Upload valid PDF -> extracts markdown text preview and allows download', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const fileInput = page.locator('#pdf-drop-zone input[type="file"]');
    await fileInput.setInputFiles(validPdfPath);

    const convertBtn = page.locator('#convert-btn');
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    const resultsContainer = page.locator('#results-container');
    await expect(resultsContainer).toBeVisible({ timeout: 20000 });

    const markdownOutput = page.locator('#markdown-output');
    await expect(markdownOutput).toBeVisible();
    const textContent = await markdownOutput.textContent();
    expect(textContent?.length).toBeGreaterThan(0);

    const downloadBtn = page.locator('#download-btn');
    await expect(downloadBtn).toBeVisible();
  });

  test('TC-2: Upload corrupted PDF -> shows clear error message banner', async ({ page }) => {
    const corruptedPdfPath = path.join(FIXTURES_DIR, 'corrupted.pdf');
    const fileInput = page.locator('#pdf-drop-zone input[type="file"]');
    await fileInput.setInputFiles(corruptedPdfPath);

    const convertBtn = page.locator('#convert-btn');
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 15000 });
    const errorMessage = page.locator('#error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-3: Upload empty (0-byte) PDF -> shows clear error message', async ({ page }) => {
    const emptyPdfPath = path.join(FIXTURES_DIR, 'empty.pdf');
    const fileInput = page.locator('#pdf-drop-zone input[type="file"]');
    await fileInput.setInputFiles(emptyPdfPath);

    const convertBtn = page.locator('#convert-btn');
    if (await convertBtn.isEnabled()) {
      await convertBtn.click();
    }

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#error-message')).not.toBeEmpty();
  });

  test('TC-4: Upload wrong file type (.txt) -> shows validation error', async ({ page }) => {
    const wrongFilePath = path.join(FIXTURES_DIR, 'wrong-file.txt');
    const fileInput = page.locator('#pdf-drop-zone input[type="file"]');
    await fileInput.setInputFiles(wrongFilePath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible();
    await expect(page.locator('#error-message')).toContainText(/valid PDF/i);
  });

  test('TC-5: Concurrency - 3 simultaneous PDF to Markdown requests complete successfully', async ({ request }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const fileBuffer = fs.readFileSync(validPdfPath);

    const makeRequest = async (index: number) => {
      const response = await request.post('/api/pdf/to-markdown', {
        headers: {
          'Origin': 'http://localhost:4321',
          'Referer': 'http://localhost:4321/dev/pdf-to-markdown',
        },
        multipart: {
          file: {
            name: `concurrent-md-${index}.pdf`,
            mimeType: 'application/pdf',
            buffer: fileBuffer,
          },
        },
      });
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(typeof json.markdown).toBe('string');
      expect(json.markdown.length).toBeGreaterThan(0);
      return { index, status: response.status() };
    };

    const results = await Promise.all([
      makeRequest(1),
      makeRequest(2),
      makeRequest(3),
    ]);

    expect(results).toHaveLength(3);
    results.forEach((res) => expect(res.status).toBe(200));
  });

  test('TC-6: 301 Redirect - /tools/pdf-to-markdown redirects to /dev/pdf-to-markdown', async ({ page, request }) => {
    const res = await request.get('/tools/pdf-to-markdown', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/dev/pdf-to-markdown');

    await page.goto('/tools/pdf-to-markdown');
    await expect(page).toHaveURL(/.*\/dev\/pdf-to-markdown/);
  });
});
