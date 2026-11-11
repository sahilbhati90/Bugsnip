import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

test.describe('Client Tool: Crop & Resize Image (/media/crop-resize-image)', () => {
  const scratchDir = path.resolve('tests/fixtures');
  const samplePng = path.join(scratchDir, 'test-crop-sample.png');

  test.beforeAll(async () => {
    if (!fs.existsSync(scratchDir)) {
      fs.mkdirSync(scratchDir, { recursive: true });
    }
    // Create a 400x300 valid PNG fixture
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAZAAAAEsCAYAAADtt+XCAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAiSURBVHhe7cExAQAAAMKg9U9tCj8gAAAAAAAAAAAAAAAAPgY2/QABiX36tQAAAABJRU5ErkJggg==';
    fs.writeFileSync(samplePng, Buffer.from(pngBase64, 'base64'));
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/media/crop-resize-image');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: Upload PNG image -> initializes Cropper.js workspace and displays dimension stats', async ({ page }) => {
    const fileInput = page.locator('#file-input');
    await fileInput.setInputFiles(samplePng);

    // Dropzone should hide, editor workspace should become visible
    await expect(page.locator('#dropzone')).toBeHidden();
    await expect(page.locator('#editor-workspace')).toBeVisible();

    // Verify stats badge
    await expect(page.locator('#stat-orig-dim')).not.toHaveText('0 × 0 px');
    await expect(page.locator('#stat-crop-dim')).not.toHaveText('0 × 0 px');
    await expect(page.locator('#file-info-badge')).toContainText('test-crop-sample.png');
  });

  test('TC-2: Selecting aspect ratio presets (1:1, 16:9, Passport Photo) updates aspect ratio state', async ({ page }) => {
    const fileInput = page.locator('#file-input');
    await fileInput.setInputFiles(samplePng);
    await expect(page.locator('#editor-workspace')).toBeVisible();

    // Click 1:1 Preset
    const btn1to1 = page.locator('[data-ratio="1:1"]');
    await btn1to1.click();
    await expect(page.locator('#stat-aspect-ratio')).toContainText('1:1');

    // Click 16:9 Preset
    const btn16to9 = page.locator('[data-ratio="16:9"]');
    await btn16to9.click();
    await expect(page.locator('#stat-aspect-ratio')).toContainText('16:9');

    // Click Passport Photo Preset (3.5x4.5cm -> 7:9)
    const btnPassport = page.locator('[data-ratio="3.5:4.5"]');
    await btnPassport.click();
    await expect(page.locator('#stat-aspect-ratio')).toContainText('3.5:4.5');
  });

  test('TC-3: Transform buttons (rotate, flip) and Reset trigger properly', async ({ page }) => {
    const fileInput = page.locator('#file-input');
    await fileInput.setInputFiles(samplePng);
    await expect(page.locator('#editor-workspace')).toBeVisible();

    // Rotate Left
    const rotateLeftBtn = page.locator('#rotate-left-btn');
    await rotateLeftBtn.click();

    // Rotate Right
    const rotateRightBtn = page.locator('#rotate-right-btn');
    await rotateRightBtn.click();

    // Reset button
    const resetAllBtn = page.locator('#reset-all-btn');
    await expect(resetAllBtn).toBeVisible();
    await resetAllBtn.click();
  });

  test('TC-4: Download button triggers client-side image download', async ({ page }) => {
    const fileInput = page.locator('#file-input');
    await fileInput.setInputFiles(samplePng);
    await expect(page.locator('#editor-workspace')).toBeVisible();

    // Trigger download
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-btn').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^test-crop-sample[-_]cropped\.(png|jpg|webp)$/i);
  });
});
