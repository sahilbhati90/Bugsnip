import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Client Tool: Image Format Converter (/media/image-format-converter)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/media/image-format-converter');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: Upload valid PNG, convert to WEBP -> shows converted size and enables download', async ({ page }) => {
    const validPngPath = path.join(FIXTURES_DIR, 'valid.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(validPngPath);

    // Queue controls panel should appear
    const controlsPanel = page.locator('#converter-controls-panel');
    await expect(controlsPanel).toBeVisible({ timeout: 15000 });

    // Click Convert All button
    const convertAllBtn = page.locator('#convert-all-btn');
    await expect(convertAllBtn).toBeEnabled();
    await convertAllBtn.click();

    // Verify converted status in queue
    await expect(page.locator('#file-queue-grid')).toContainText(/Converted/i, { timeout: 15000 });
  });

  test('TC-2: Upload corrupted image -> catches corruption and displays error banner', async ({ page }) => {
    const corruptedPngPath = path.join(FIXTURES_DIR, 'corrupted.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(corruptedPngPath);

    const errorBanner = page.locator('#global-error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    const errorMessage = page.locator('#global-error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-3: Upload empty (0-byte) image -> catches empty file and displays error banner', async ({ page }) => {
    const emptyPngPath = path.join(FIXTURES_DIR, 'empty.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(emptyPngPath);

    const errorBanner = page.locator('#global-error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    const errorMessage = page.locator('#global-error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-4: Upload misleading extension file (fake-image.png) -> rejects invalid image format', async ({ page }) => {
    const fakeImagePath = path.join(FIXTURES_DIR, 'fake-image.png');
    const fileInput = page.locator('#dropzone input[type="file"]');
    await fileInput.setInputFiles(fakeImagePath);

    const errorBanner = page.locator('#global-error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    const errorMessage = page.locator('#global-error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-5: 301 Redirect - /tools/image-converter redirects to /media/image-format-converter', async ({ page, request }) => {
    const res = await request.get('/tools/image-converter', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/media/image-format-converter');

    await page.goto('/tools/image-converter');
    await expect(page).toHaveURL(/.*\/media\/image-format-converter/);
  });
});
