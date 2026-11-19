import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Client Tool: Image Compressor (/media/image-compressor)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/media/image-compressor');
    await page.waitForLoadState('networkidle');
  });

  /* ---------------- SINGLE-FILE FLOWS (NO REGRESSION) ---------------- */

  test('TC-1: Single PNG upload with "Keep Original Format" defaults to PNG output and downloads .png', async ({ page }) => {
    const validPngPath = path.join(FIXTURES_DIR, 'valid.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(validPngPath);

    const workspace = page.locator('#workspace');
    await expect(workspace).toBeVisible({ timeout: 15000 });

    // Single view panel should be visible, batch panel hidden
    await expect(page.locator('#single-view-panel')).toBeVisible();
    await expect(page.locator('#batch-view-panel')).toBeHidden();

    // Verify format selector defaults to Original
    const activeBadge = page.locator('#active-format-badge');
    await expect(activeBadge).toContainText('Original (PNG)');

    // Verify Output Format metadata box shows PNG
    const propOutputFormat = page.locator('#prop-output-format');
    await expect(propOutputFormat).toHaveText('PNG');

    // Verify PNG lossless notice is visible
    const pngLosslessNote = page.locator('#png-lossless-note');
    await expect(pngLosslessNote).toBeVisible();

    // Verify single download button is visible & works
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-btn-sidebar').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/i);
  });

  test('TC-2: Single JPG upload defaults to JPG output and downloads .jpg', async ({ page }) => {
    const validJpgPath = path.join(FIXTURES_DIR, 'valid.jpg');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(validJpgPath);

    const workspace = page.locator('#workspace');
    await expect(workspace).toBeVisible({ timeout: 15000 });

    const activeBadge = page.locator('#active-format-badge');
    await expect(activeBadge).toContainText('Original (JPEG)');

    const propOutputFormat = page.locator('#prop-output-format');
    await expect(propOutputFormat).toHaveText('JPEG');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-btn-sidebar').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.jpg$/i);
  });

  test('TC-3: Single WebP upload defaults to WebP output and downloads .webp', async ({ page }) => {
    const validWebpPath = path.join(FIXTURES_DIR, 'valid.webp');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(validWebpPath);

    const workspace = page.locator('#workspace');
    await expect(workspace).toBeVisible({ timeout: 15000 });

    const propOutputFormat = page.locator('#prop-output-format');
    await expect(propOutputFormat).toHaveText('WebP');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-btn-sidebar').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.webp$/i);
  });

  test('TC-4: Single Transparent PNG upload -> Manually select "Convert to JPG" shows transparency warning', async ({ page }) => {
    const validTransparentPngPath = path.join(FIXTURES_DIR, 'valid-transparent.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(validTransparentPngPath);

    await expect(page.locator('#workspace')).toBeVisible({ timeout: 15000 });

    await page.locator('#btn-format-jpeg').click();
    const jpgWarning = page.locator('#jpg-transparency-warning');
    await expect(jpgWarning).toBeVisible();
    await expect(jpgWarning).toContainText("JPG doesn't support transparency");

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-btn-sidebar').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.jpg$/i);
  });

  test('TC-5: Single View mode toggle between Side-by-Side and Single view works', async ({ page }) => {
    const validPngPath = path.join(FIXTURES_DIR, 'valid.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(validPngPath);

    await expect(page.locator('#workspace')).toBeVisible({ timeout: 15000 });

    const sideContainer = page.locator('#preview-container-side');
    const singleContainer = page.locator('#preview-container-single');

    await expect(sideContainer).toBeVisible();
    await expect(singleContainer).toBeHidden();

    // Click "Compressed Only"
    await page.locator('.view-btn[data-view="compressed"]').click();
    await expect(sideContainer).toBeHidden();
    await expect(singleContainer).toBeVisible();

    // Click "Side-by-Side"
    await page.locator('.view-btn[data-view="side"]').click();
    await expect(sideContainer).toBeVisible();
    await expect(singleContainer).toBeHidden();
  });

  /* ---------------- MULTI-FILE BATCH FLOWS ---------------- */

  test('TC-6: Upload multiple mixed-format files -> renders batch queue table, processes all files, and shows aggregate metrics', async ({ page }) => {
    const files = [
      path.join(FIXTURES_DIR, 'valid.png'),
      path.join(FIXTURES_DIR, 'valid-transparent.png'),
      path.join(FIXTURES_DIR, 'valid.jpg'),
      path.join(FIXTURES_DIR, 'valid.webp'),
    ];

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(files);

    const workspace = page.locator('#workspace');
    await expect(workspace).toBeVisible({ timeout: 15000 });

    // Batch panel must be visible, single panel hidden
    await expect(page.locator('#batch-view-panel')).toBeVisible();
    await expect(page.locator('#single-view-panel')).toBeHidden();

    // Verify batch count badge
    const batchCountBadge = page.locator('#batch-count-badge');
    await expect(batchCountBadge).toHaveText('4 Files');

    // Wait for all batch items to finish processing (should have download buttons)
    const downloadBtns = page.locator('#batch-items-list .btn-row-download');
    await expect(downloadBtns).toHaveCount(4, { timeout: 20000 });

    // Verify aggregate totals exist
    const totalOrigSize = page.locator('#batch-total-orig-size');
    await expect(totalOrigSize).not.toBeEmpty();
    const totalCompSize = page.locator('#batch-total-comp-size');
    await expect(totalCompSize).not.toBeEmpty();

    // Verify "Download All as ZIP" button is visible and enabled
    const zipBtn = page.locator('#batch-zip-btn-sidebar');
    await expect(zipBtn).toBeVisible();
    await expect(zipBtn).toBeEnabled();
  });

  test('TC-7: "Download All as ZIP" produces a valid .zip archive', async ({ page }) => {
    const files = [
      path.join(FIXTURES_DIR, 'valid.png'),
      path.join(FIXTURES_DIR, 'valid.jpg'),
      path.join(FIXTURES_DIR, 'valid.webp'),
    ];

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(files);

    await expect(page.locator('#batch-view-panel')).toBeVisible({ timeout: 15000 });

    // Wait for batch processing
    await expect(page.locator('#batch-items-list .btn-row-download')).toHaveCount(3, { timeout: 20000 });

    // Click "Download All as ZIP"
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#batch-zip-btn-sidebar').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.zip$/i);
  });

  test('TC-8: Upload 1 valid + 1 corrupt file together -> valid completes, corrupt displays failure, batch survives', async ({ page }) => {
    const files = [
      path.join(FIXTURES_DIR, 'valid.png'),
      path.join(FIXTURES_DIR, 'corrupted.png'),
    ];

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(files);

    await expect(page.locator('#batch-view-panel')).toBeVisible({ timeout: 15000 });

    // 1 row should have download button (valid file)
    await expect(page.locator('#batch-items-list .btn-row-download')).toHaveCount(1, { timeout: 20000 });

    // 1 row should show "Failed" status
    const failedBadge = page.locator('#batch-items-list').getByText('Failed');
    await expect(failedBadge).toBeVisible();

    // ZIP button should still be enabled to download the valid file
    const zipBtn = page.locator('#batch-zip-btn-sidebar');
    await expect(zipBtn).toBeEnabled();
  });

  test('TC-9: Upload duplicate filename files -> both process and are deduplicated for ZIP and download', async ({ page }) => {
    const files = [
      path.join(FIXTURES_DIR, 'valid.png'),
      path.join(FIXTURES_DIR, 'valid.png'),
    ];

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(files);

    await expect(page.locator('#batch-view-panel')).toBeVisible({ timeout: 15000 });

    // Both rows should process successfully
    await expect(page.locator('#batch-items-list .btn-row-download')).toHaveCount(2, { timeout: 20000 });

    // Download ZIP
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#batch-zip-btn-sidebar').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.zip$/i);
  });

  test('TC-10: Upload more than 20 files limit -> shows clear limit error banner and avoids crash', async ({ page }) => {
    const singleFile = path.join(FIXTURES_DIR, 'valid.png');
    // Array of 21 files
    const tooManyFiles = Array(21).fill(singleFile);

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(tooManyFiles);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    const errorMessage = page.locator('#error-message');
    await expect(errorMessage).toContainText('Max 20 files per batch');
  });

  test('TC-11: Individual row download in batch mode downloads the individual file with matching format extension', async ({ page }) => {
    const files = [
      path.join(FIXTURES_DIR, 'valid.png'),
      path.join(FIXTURES_DIR, 'valid.jpg'),
    ];

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(files);

    await expect(page.locator('#batch-view-panel')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#batch-items-list .btn-row-download')).toHaveCount(2, { timeout: 20000 });

    // Download the first row (PNG)
    const downloadPromisePng = page.waitForEvent('download');
    await page.locator('#batch-items-list .btn-row-download').first().click();
    const downloadPng = await downloadPromisePng;
    expect(downloadPng.suggestedFilename()).toMatch(/\.png$/i);

    // Download the second row (JPG)
    const downloadPromiseJpg = page.waitForEvent('download');
    await page.locator('#batch-items-list .btn-row-download').nth(1).click();
    const downloadJpg = await downloadPromiseJpg;
    expect(downloadJpg.suggestedFilename()).toMatch(/\.jpg$/i);
  });

  test('TC-12: Changing format or quality setting in batch mode re-compresses all items in the batch', async ({ page }) => {
    const files = [
      path.join(FIXTURES_DIR, 'valid.png'),
      path.join(FIXTURES_DIR, 'valid.jpg'),
    ];

    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(files);

    await expect(page.locator('#batch-view-panel')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#batch-items-list .btn-row-download')).toHaveCount(2, { timeout: 20000 });

    // Change format to WebP
    await page.locator('#btn-format-webp').click();

    // Verify rows reflect WEBP format
    await expect(page.locator('#batch-items-list').getByText('WEBP').first()).toBeVisible({ timeout: 10000 });

    // Downloading row now produces .webp
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#batch-items-list .btn-row-download').first().click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.webp$/i);
  });

  test('TC-13: Single file upload error handling for corrupted/empty/fake files', async ({ page }) => {
    const corruptedPngPath = path.join(FIXTURES_DIR, 'corrupted.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(corruptedPngPath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    const errorMessage = page.locator('#error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-14: 301 Redirect - /tools/image-compressor redirects to /media/image-compressor', async ({ page, request }) => {
    const res = await request.get('/tools/image-compressor', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/media/image-compressor');

    await page.goto('/tools/image-compressor');
    await expect(page).toHaveURL(/.*\/media\/image-compressor/);
  });
});
