import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Server Tool: Audio Trimmer (/media/audio-trimmer)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/media/audio-trimmer');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: Upload valid WAV -> inspects duration, shows trim controls, trims audio and offers download', async ({ page }) => {
    const validWavPath = path.join(FIXTURES_DIR, 'valid.wav');
    const fileInput = page.locator('#audio-drop-zone input[type="file"]');
    await fileInput.setInputFiles(validWavPath);

    // Verify trim controls appear after audio inspection
    const trimControls = page.locator('#trim-controls');
    await expect(trimControls).toBeVisible({ timeout: 20000 });

    const totalDurationLabel = page.locator('#total-duration-label');
    await expect(totalDurationLabel).toBeVisible();

    const trimBtn = page.locator('#trim-btn');
    await expect(trimBtn).toBeEnabled();
    await trimBtn.click();

    const resultsContainer = page.locator('#results-container');
    await expect(resultsContainer).toBeVisible({ timeout: 25000 });

    const downloadBtn = page.locator('#download-btn');
    await expect(downloadBtn).toBeVisible();
    await expect(page.locator('#result-filename-label')).not.toBeEmpty();
  });

  test('TC-2: Upload corrupted audio -> shows clear error message banner', async ({ page }) => {
    const corruptedWavPath = path.join(FIXTURES_DIR, 'corrupted.wav');
    const fileInput = page.locator('#audio-drop-zone input[type="file"]');
    await fileInput.setInputFiles(corruptedWavPath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 15000 });
    const errorMessage = page.locator('#error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-3: Upload empty (0-byte) audio -> shows error message', async ({ page }) => {
    const emptyWavPath = path.join(FIXTURES_DIR, 'empty.wav');
    const fileInput = page.locator('#audio-drop-zone input[type="file"]');
    await fileInput.setInputFiles(emptyWavPath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#error-message')).not.toBeEmpty();
  });

  test('TC-4: Upload wrong file type (.txt) -> shows validation error', async ({ page }) => {
    const wrongFilePath = path.join(FIXTURES_DIR, 'wrong-file.txt');
    const fileInput = page.locator('#audio-drop-zone input[type="file"]');
    await fileInput.setInputFiles(wrongFilePath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#error-message')).not.toBeEmpty();
  });

  test('TC-5: Concurrency - 3 simultaneous audio trim requests complete successfully without collision', async ({ request }) => {
    const validWavPath = path.join(FIXTURES_DIR, 'valid.wav');
    const fileBuffer = fs.readFileSync(validWavPath);

    const makeRequest = async (index: number) => {
      const response = await request.post('/api/audio/trim', {
        headers: {
          'Origin': 'http://localhost:4321',
          'Referer': 'http://localhost:4321/media/audio-trimmer',
        },
        multipart: {
          file: {
            name: `concurrent-audio-${index}.wav`,
            mimeType: 'audio/wav',
            buffer: fileBuffer,
          },
          startTime: 0,
          endTime: 0.5,
          format: 'wav',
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

  test('TC-6: 301 Redirect - /tools/audio-trimmer redirects to /media/audio-trimmer', async ({ page, request }) => {
    const res = await request.get('/tools/audio-trimmer', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('/media/audio-trimmer');

    await page.goto('/tools/audio-trimmer');
    await expect(page).toHaveURL(/.*\/media\/audio-trimmer/);
  });

  test('TC-7: SEO & Canonical Tag - Canonical URL points to /media/audio-trimmer', async ({ page, request }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/media/audio-trimmer');

    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav.locator('a[href="/media"]')).toBeVisible();

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('https://bugsnip.com/media/audio-trimmer');
    expect(sitemapXml).not.toContain('https://bugsnip.com/tools/audio-trimmer');
  });
});
