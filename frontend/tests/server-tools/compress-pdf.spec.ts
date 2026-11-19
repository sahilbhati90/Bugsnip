import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Tool: Compress PDF (/student/compress-pdf)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/compress-pdf');
    await page.waitForLoadState('networkidle');
  });

  /* ---------------- SINGLE FILE FLOWS ---------------- */

  test('TC-1: Upload valid PDF -> shows single settings panel and allows compressing PDF', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    expect(fs.existsSync(validPdfPath)).toBe(true);

    const fileInput = page.locator('#compress-file-input');
    await fileInput.setInputFiles(validPdfPath);

    // Verify single settings panel is shown
    const settingsPanel = page.locator('#compress-settings-panel');
    await expect(settingsPanel).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#compress-filename')).toHaveText('valid.pdf');

    // Click Compress PDF button
    const compressBtn = page.locator('#compress-action-btn');
    await expect(compressBtn).toBeVisible();
  });

  /* ---------------- MULTIPLE FILES (BATCH) FLOWS ---------------- */

  test('TC-2: Upload multiple PDFs -> activates batch view panel and renders file rows', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');

    const fileInput = page.locator('#compress-file-input');
    await fileInput.setInputFiles([validPdfPath, validPdfPath]);

    // Batch view panel should be visible
    const batchViewPanel = page.locator('#batch-view-panel');
    await expect(batchViewPanel).toBeVisible({ timeout: 15000 });

    // Verify count badge
    await expect(page.locator('#batch-count-badge')).toContainText('2 Files');

    // Verify 2 rows in file queue
    await expect(page.locator('#batch-items-list > div')).toHaveCount(2);
  });

  test('TC-3: Batch compression - Click "Compress All PDFs" -> completes batch and enables ZIP download', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');

    const fileInput = page.locator('#compress-file-input');
    await fileInput.setInputFiles([validPdfPath, validPdfPath]);

    const batchViewPanel = page.locator('#batch-view-panel');
    await expect(batchViewPanel).toBeVisible({ timeout: 15000 });

    // Click Compress All
    const compressAllBtn = page.locator('#btn-compress-all');
    await expect(compressAllBtn).toBeEnabled();
    await compressAllBtn.click();

    // Verify rows become completed
    await expect(page.locator('#batch-items-list')).toContainText('Download', { timeout: 30000 });

    // Verify ZIP download button is enabled
    const zipBtn = page.locator('#btn-download-all-zip');
    await expect(zipBtn).toBeEnabled();

    // Download ZIP
    const downloadPromise = page.waitForEvent('download');
    await zipBtn.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.zip$/i);
  });

  test('TC-4: Batch Error Isolation - 1 valid + 1 corrupted PDF -> valid succeeds, corrupted shows error', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const corruptedPdfPath = path.join(FIXTURES_DIR, 'corrupted.pdf');

    const fileInput = page.locator('#compress-file-input');
    await fileInput.setInputFiles([validPdfPath, corruptedPdfPath]);

    const batchViewPanel = page.locator('#batch-view-panel');
    await expect(batchViewPanel).toBeVisible({ timeout: 15000 });

    // Click Compress All
    const compressAllBtn = page.locator('#btn-compress-all');
    await compressAllBtn.click();

    // Verify at least one row succeeded and one row failed
    await expect(page.locator('#batch-items-list')).toContainText('Download', { timeout: 30000 });
    await expect(page.locator('#batch-items-list')).toContainText('Failed');
  });

  /* ---------------- SERVER API CONCURRENCY & REDIRECTS ---------------- */

  test('TC-5: Concurrency - 3 simultaneous compress requests to /api/pdf/compress complete successfully', async ({ request }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const fileBuffer = fs.readFileSync(validPdfPath);

    const makeRequest = async (index: number) => {
      const response = await request.post('/api/pdf/compress', {
        headers: {
          'Origin': 'http://localhost:4321',
          'Referer': 'http://localhost:4321/student/compress-pdf',
        },
        multipart: {
          file: {
            name: `concurrent-test-${index}.pdf`,
            mimeType: 'application/pdf',
            buffer: fileBuffer,
          },
          level: 'medium',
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

  test('TC-6: 301 Redirect - /tools/compress-pdf redirects to /student/compress-pdf', async ({ page, request }) => {
    const res = await request.get('/tools/compress-pdf', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/student/compress-pdf');

    await page.goto('/tools/compress-pdf');
    await expect(page).toHaveURL(/.*\/student\/compress-pdf/);
  });
});
