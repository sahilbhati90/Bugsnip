import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Server Tool: Video to GIF (/media/video-to-gif)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/media/video-to-gif');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: Upload valid MP4 -> inspects duration, shows controls, converts to animated GIF and allows download', async ({ page }) => {
    const validMp4Path = path.join(FIXTURES_DIR, 'valid.mp4');
    const fileInput = page.locator('#video-drop-zone input[type="file"]');
    await fileInput.setInputFiles(validMp4Path);

    // Verify converter controls appear
    const converterControls = page.locator('#converter-controls');
    await expect(converterControls).toBeVisible({ timeout: 20000 });

    const convertBtn = page.locator('#convert-btn');
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    const resultsContainer = page.locator('#results-container');
    await expect(resultsContainer).toBeVisible({ timeout: 35000 });

    const downloadBtn = page.locator('#download-btn');
    await expect(downloadBtn).toBeVisible();
    await expect(page.locator('#result-gif-image')).toBeVisible();
  });

  test('TC-2: Upload corrupted video -> shows clear error message banner', async ({ page }) => {
    const corruptedMp4Path = path.join(FIXTURES_DIR, 'corrupted.mp4');
    const fileInput = page.locator('#video-drop-zone input[type="file"]');
    await fileInput.setInputFiles(corruptedMp4Path);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 15000 });
    const errorMessage = page.locator('#error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-3: Upload empty (0-byte) video -> shows error message', async ({ page }) => {
    const emptyMp4Path = path.join(FIXTURES_DIR, 'empty.mp4');
    const fileInput = page.locator('#video-drop-zone input[type="file"]');
    await fileInput.setInputFiles(emptyMp4Path);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#error-message')).not.toBeEmpty();
  });

  test('TC-4: Upload wrong file type (.txt) -> shows validation error', async ({ page }) => {
    const wrongFilePath = path.join(FIXTURES_DIR, 'wrong-file.txt');
    const fileInput = page.locator('#video-drop-zone input[type="file"]');
    await fileInput.setInputFiles(wrongFilePath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#error-message')).not.toBeEmpty();
  });

  test('TC-5: Concurrency - 3 simultaneous Video to GIF requests complete successfully without collision', async ({ request }) => {
    const validMp4Path = path.join(FIXTURES_DIR, 'valid.mp4');
    const fileBuffer = fs.readFileSync(validMp4Path);

    const makeRequest = async (index: number) => {
      const response = await request.post('/api/video/to-gif', {
        headers: {
          'Origin': 'http://localhost:4321',
          'Referer': 'http://localhost:4321/media/video-to-gif',
        },
        multipart: {
          file: {
            name: `concurrent-vid-${index}.mp4`,
            mimeType: 'video/mp4',
            buffer: fileBuffer,
          },
          startTime: 0,
          endTime: 0.5,
          fps: 10,
          width: 320,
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

  test('TC-6: 301 Redirect - /tools/video-to-gif redirects to /media/video-to-gif', async ({ page, request }) => {
    const res = await request.get('/tools/video-to-gif', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/media/video-to-gif');

    await page.goto('/tools/video-to-gif');
    await expect(page).toHaveURL(/.*\/media\/video-to-gif/);
  });
});
