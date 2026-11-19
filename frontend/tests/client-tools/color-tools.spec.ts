import { test, expect } from '@playwright/test';

test.describe('Client Tools: Color & Design Suite', () => {
  test.describe('1. Color Converter (/dev/color-converter)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/color-converter');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-CLR-1: HEX color conversion synchronizes RGB, HSL, and OKLCH values', async ({ page }) => {
      const hexInput = page.locator('#cc-hex-input');
      const rInput = page.locator('#cc-r');
      const gInput = page.locator('#cc-g');
      const bInput = page.locator('#cc-b');
      const hslInput = page.locator('#cc-hsl-input');
      const oklchInput = page.locator('#cc-oklch-input');

      await hexInput.fill('#10B981');
      await hexInput.dispatchEvent('input');

      await expect(rInput).toHaveValue('16');
      await expect(gInput).toHaveValue('185');
      await expect(bInput).toHaveValue('129');
      await expect(hslInput).toHaveValue(/hsl\(/);
      await expect(oklchInput).toHaveValue(/oklch\(/);
    });

    test('TC-CLR-2: Preset palette button loads preset color values', async ({ page }) => {
      const presetBtn = page.locator('.cc-preset-btn').first();
      const hexDisplay = page.locator('#cc-hex-display');

      await presetBtn.click();
      await expect(hexDisplay).not.toBeEmpty();
    });
  });

  test.describe('2. Color Picker & CSS Gradient Generator (/media/color-picker-gradient-generator)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/media/color-picker-gradient-generator');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-CPG-1: Single Color Inspector updates hex and format cards', async ({ page }) => {
      const hexInput = page.locator('#hex-text-input');
      const hexDisplay = page.locator('#main-hex-display');

      await hexInput.fill('FF5722');
      await hexInput.dispatchEvent('change');

      await expect(hexDisplay).toHaveText('#FF5722');
    });

    test('TC-CPG-2: CSS Gradient Generator mode renders gradient preview and CSS output', async ({ page }) => {
      const gradientTab = page.locator('#tab-btn-gradient');
      await gradientTab.click();

      const gradientPreview = page.locator('#gradient-preview-canvas');
      const cssCode = page.locator('#css-code-display');

      await expect(gradientPreview).toBeVisible();
      await expect(cssCode).toBeVisible();
      await expect(cssCode).toContainText('gradient');
    });
  });
});
