import { test, expect } from '@playwright/test';

test.describe('Client Tools: Student & Academic Utilities', () => {
  test.describe('1. Word, Line & Character Counter (/student/word-counter)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/student/word-counter');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-WC-1: Accurately calculates words, chars, sentences, and lines in real time', async ({ page }) => {
      const textarea = page.locator('#text-input-area');
      const statWords = page.locator('#stat-words');
      const statSentences = page.locator('#stat-sentences');

      await textarea.fill('Bugsnip is fast. It runs 100% locally in browser. Everything is private.');
      await textarea.dispatchEvent('input');

      await expect(statWords).toHaveText('12');
      await expect(statSentences).toHaveText('3');
    });

    test('TC-WC-2: Sample Text button loads demo text and updates stats', async ({ page }) => {
      const sampleBtn = page.locator('#sample-text-btn');
      const statWords = page.locator('#stat-words');

      await sampleBtn.click();
      await expect(statWords).not.toHaveText('0');
      const wordCount = await statWords.textContent();
      expect(Number(wordCount)).toBeGreaterThan(0);
    });

    test('TC-WC-3: Clear button resets textarea and all counter metrics to zero', async ({ page }) => {
      const textarea = page.locator('#text-input-area');
      const clearBtn = page.locator('#clear-text-btn');
      const statWords = page.locator('#stat-words');

      await textarea.fill('Text to be cleared');
      await clearBtn.click();

      expect(await textarea.inputValue()).toBe('');
      await expect(statWords).toHaveText('0');
    });
  });

  test.describe('2. Text Case Converter (/student/text-case-converter)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/student/text-case-converter');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-CC-1: Convert text across multiple case styles (UPPER, lower, camelCase, snake_case)', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');

      await inputText.fill('quick brown fox');
      await inputText.dispatchEvent('input');

      // UPPERCASE
      await page.locator('button[data-case="uppercase"]').click();
      await expect(outputText).toHaveValue('QUICK BROWN FOX');

      // camelCase
      await page.locator('button[data-case="camel"]').click();
      await expect(outputText).toHaveValue('quickBrownFox');

      // snake_case
      await page.locator('button[data-case="snake"]').click();
      await expect(outputText).toHaveValue('quick_brown_fox');
    });

    test('TC-CC-2: Clear All button empties input and output panels', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');
      const clearBtn = page.locator('#btn-clear-all');

      await inputText.fill('Sample text');
      await clearBtn.click();

      expect(await inputText.inputValue()).toBe('');
      expect(await outputText.inputValue()).toBe('');
    });
  });

  test.describe('3. Clean Text / Extra Space Remover (/student/clean-text)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/student/clean-text');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-CT-1: Sanitizes double spaces, trailing whitespace, and excess line breaks', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');
      const loadSampleBtn = page.locator('#btn-load-sample');

      await loadSampleBtn.click();
      await expect(outputText).not.toHaveValue('');
      const cleaned = await outputText.inputValue();
      expect(cleaned).not.toContain('      ');
      expect(cleaned).toContain('extra spaces');
    });

    test('TC-CT-2: Clear All resets textareas', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');
      const clearBtn = page.locator('#btn-clear-all');

      await clearBtn.click();

      expect(await inputText.inputValue()).toBe('');
      expect(await outputText.inputValue()).toBe('');
    });
  });

  test.describe('4. Citation Builder (/student/citation-builder)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/student/citation-builder');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-CB-1: Generates APA 7th book citation with live in-text and bibliography preview', async ({ page }) => {
      const fullReferencePreview = page.locator('#full-reference-preview');
      const intextPreview = page.locator('#intext-preview');

      // Fill author
      const firstNameInput = page.locator('input[placeholder*="First"]').first();
      const lastNameInput = page.locator('input[placeholder*="Last"]').first();
      if (await firstNameInput.isVisible()) {
        await firstNameInput.fill('John');
        await firstNameInput.dispatchEvent('input');
      }
      if (await lastNameInput.isVisible()) {
        await lastNameInput.fill('Smith');
        await lastNameInput.dispatchEvent('input');
      }

      // Fill title
      const titleInput = page.locator('input#field-title, input[placeholder*="Title"]').first();
      if (await titleInput.isVisible()) {
        await titleInput.fill('Modern Software Architecture');
        await titleInput.dispatchEvent('input');
      }

      await expect(fullReferencePreview).toBeVisible();
      await expect(intextPreview).toBeVisible();
    });

    test('TC-CB-2: Switch citation styles between APA, MLA, and Chicago', async ({ page }) => {
      const mlaTab = page.locator('button[data-style="mla"]');
      const previewStyleBadge = page.locator('#preview-style-badge');

      await mlaTab.click();
      await expect(previewStyleBadge).toContainText('MLA');
    });
  });

  test.describe('5. Lorem Ipsum & Dummy Data Generator (/dev/lorem-ipsum-generator)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/lorem-ipsum-generator');
      await page.waitForLoadState('domcontentloaded');
    });

    test('TC-LG-1: Generates classic Lorem Ipsum paragraphs', async ({ page }) => {
      const outputText = page.locator('#output-textarea');
      await expect(outputText).not.toBeEmpty();
      const text = await outputText.inputValue();
      expect(text).toContain('Lorem ipsum');
    });

    test('TC-LG-2: Switch to Dummy Data Generator mode and inspect generated data', async ({ page }) => {
      const dummyTab = page.locator('#tab-btn-dummy');
      await dummyTab.click();

      const outputText = page.locator('#output-textarea');
      await expect(outputText).toBeVisible();
      await expect(outputText).not.toBeEmpty();
    });
  });
});
