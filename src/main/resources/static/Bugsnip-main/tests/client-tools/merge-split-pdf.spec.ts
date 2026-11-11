import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Client Tool: Merge PDF & Split PDF (/student/merge-split-pdf)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/merge-split-pdf');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-MSP-1: Merge PDF queue management and button enablement (< 2 files disabled, >= 2 files enabled)', async ({ page }) => {
    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const mergeFileInput = page.locator('#merge-file-input');
    const mergeActionBtn = page.locator('#merge-action-btn');
    const mergeClearBtn = page.locator('#merge-clear-btn');
    const mergeStatusText = page.locator('#merge-status-text');

    // Initially disabled
    await expect(mergeActionBtn).toBeDisabled();
    await expect(mergeStatusText).toContainText('Add at least 2 PDFs');

    // Upload 1 file
    await mergeFileInput.setInputFiles(validPdfPath);
    await expect(mergeActionBtn).toBeDisabled();
    await expect(mergeStatusText).toContainText('1 file(s) in queue');

    // Upload 2 files
    await mergeFileInput.setInputFiles([validPdfPath, validPdfPath]);
    await expect(mergeActionBtn).toBeEnabled();
    await expect(mergeStatusText).toContainText('Ready to merge');

    // Clear queue
    await mergeClearBtn.click();
    await expect(mergeActionBtn).toBeDisabled();
  });

  test('TC-MSP-2: Split PDF mode loads PDF document and calculates page metrics', async ({ page }) => {
    const splitTab = page.locator('#tab-btn-split');
    await splitTab.click();

    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const splitFileInput = page.locator('#split-file-input');
    await splitFileInput.setInputFiles(validPdfPath);

    const splitControls = page.locator('#split-controls');
    await expect(splitControls).toBeVisible({ timeout: 10000 });

    const splitFilename = page.locator('#split-filename');
    await expect(splitFilename).toHaveText('valid.pdf');

    const splitFilemeta = page.locator('#split-filemeta');
    await expect(splitFilemeta).toContainText('page');
  });

  test('TC-MSP-3: Split PDF extraction mode switching (All Pages vs Custom Page Range)', async ({ page }) => {
    const splitTab = page.locator('#tab-btn-split');
    await splitTab.click();

    const validPdfPath = path.join(FIXTURES_DIR, 'valid.pdf');
    const splitFileInput = page.locator('#split-file-input');
    await splitFileInput.setInputFiles(validPdfPath);

    const modeBtnCustom = page.locator('#mode-btn-custom');
    const customRangeCtr = page.locator('#custom-range-container');
    const modeBtnAll = page.locator('#mode-btn-all');

    // Toggle Custom Range
    await modeBtnCustom.click();
    await expect(customRangeCtr).toBeVisible();

    // Toggle All Pages
    await modeBtnAll.click();
    await expect(customRangeCtr).toBeHidden();
  });
});
